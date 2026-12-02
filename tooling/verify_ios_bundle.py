"""Verify metadata and privacy manifests before uploading Garden Ninja to Apple."""

import argparse
from hashlib import sha256
from pathlib import Path, PurePosixPath
import plistlib
import re
from zipfile import ZipFile


APP_BUNDLE_ID = "com.corsairlabs.gardenNinja"
MANIFEST = "PrivacyInfo.xcprivacy"
CHOICE = f"Frameworks/InMobiCMP.framework/{MANIFEST}"
CHARTBOOST = f"ChartboostPrivacyInfo.bundle/{MANIFEST}"
# The pinned Chartboost SDK supplies this manifest. Keep the signed vendor bytes intact.
CHARTBOOST_HASH = "db87687fdcbd1436c23043f40254a0830207fd52e57553d8fef07d34d37e6b56"
CHOICE_HASH = "61f64d2d0609fa6700cfcbd0ce426fa43fd81be2397967e765830bc674405192"
HOST = re.compile(r"[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+", re.I | re.ASCII)
AD_NETWORK = re.compile(r"[a-z0-9]{10}\.(?:skadnetwork|adattributionkit)")


def read_bundle(path):
    if path.is_dir():
        return (path / "Info.plist").read_bytes(), {
            member.relative_to(path).as_posix(): member.read_bytes()
            for member in path.rglob(MANIFEST)
        }

    with ZipFile(path) as archive:
        paths = [PurePosixPath(name) for name in archive.namelist()]
        app_infos = [
            entry for entry in paths
            if len(entry.parts) == 3 and entry.parts[0] == "Payload"
            and entry.parts[1].endswith(".app") and entry.name == "Info.plist"
        ]
        if len(app_infos) != 1:
            raise ValueError("Expected exactly one app in the exported IPA")
        info = app_infos[0]
        manifests = {
            str(entry.relative_to(info.parent)): archive.read(str(entry))
            for entry in paths
            if entry.is_relative_to(info.parent) and ".." not in entry.parts
            and entry.name == MANIFEST
        }
        return archive.read(str(info)), manifests


def verify_tracking(contents):
    manifest = plistlib.loads(contents)
    if not isinstance(manifest, dict):
        raise ValueError("manifest must be a dictionary")
    tracking = manifest.get("NSPrivacyTracking", False)
    domains = manifest.get("NSPrivacyTrackingDomains", [])
    if not isinstance(tracking, bool):
        raise ValueError("NSPrivacyTracking must be a Boolean")
    if not isinstance(domains, list) or any(
        not isinstance(domain, str) or not HOST.fullmatch(domain) for domain in domains
    ):
        raise ValueError("NSPrivacyTrackingDomains must contain only domain names")
    if tracking != bool(domains):
        raise ValueError("NSPrivacyTracking and the presence of tracking domains must agree")


def verify(path, version, build):
    info_bytes, manifests = read_bundle(path)
    info = plistlib.loads(info_bytes)
    if path.is_dir():
        native_paths = [member.as_posix() for member in (path / "Frameworks").rglob("*")]
    else:
        with ZipFile(path) as archive:
            native_paths = archive.namelist()
    if (
        "GADApplicationIdentifier" in info
        or any("GoogleMobileAds.framework/" in name for name in native_paths)
    ):
        raise ValueError("The iOS candidate must not include the Google Ads SDK")
    expected = {
        "CFBundleIdentifier": APP_BUNDLE_ID,
        "CFBundleShortVersionString": version,
    }
    if build is not None:
        expected["CFBundleVersion"] = build
    for key, value in expected.items():
        if info.get(key) != value:
            raise ValueError(f"Unexpected {key} in iOS candidate")
    tracking_description = info.get("NSUserTrackingUsageDescription")
    if not isinstance(tracking_description, str) or not tracking_description.strip():
        raise ValueError("Missing the iOS tracking permission description")
    ad_networks = info.get("SKAdNetworkItems")
    if not ad_networks or not isinstance(ad_networks, list) or any(
        not isinstance(item, dict)
        or not AD_NETWORK.fullmatch(str(item.get("SKAdNetworkIdentifier", "")))
        for item in ad_networks
    ):
        raise ValueError("Missing or invalid LevelPlay SKAdNetwork identifiers")
    missing = {MANIFEST, CHARTBOOST, CHOICE} - manifests.keys()
    if missing:
        available = ", ".join(sorted(manifests)) or "none"
        names = ", ".join(sorted(missing))
        raise ValueError(f"Missing privacy manifests: {names}. Found: {available}")
    if sha256(manifests[CHARTBOOST]).hexdigest() != CHARTBOOST_HASH:
        raise ValueError("Chartboost privacy manifest differs from the pinned SDK")
    if sha256(manifests[CHOICE]).hexdigest() != CHOICE_HASH:
        raise ValueError("InMobi Choice privacy manifest differs from the pinned SDK")
    if info.get("ITSAppUsesNonExemptEncryption") is not False:
        raise ValueError("Unexpected export-compliance declaration")

    for name, contents in sorted(manifests.items()):
        try:
            verify_tracking(contents)
        except (ValueError, plistlib.InvalidFileException) as error:
            raise ValueError(f"{name}: {error}") from error
        print(f"Verified privacy manifest: {name}")
    app_privacy = plistlib.loads(manifests[MANIFEST])
    accessed_apis = app_privacy.get("NSPrivacyAccessedAPITypes", [])
    if not isinstance(accessed_apis, list) or not any(
        isinstance(item, dict)
        and item.get("NSPrivacyAccessedAPIType") == "NSPrivacyAccessedAPICategoryUserDefaults"
        and isinstance(item.get("NSPrivacyAccessedAPITypeReasons"), list)
        and "CA92.1" in item["NSPrivacyAccessedAPITypeReasons"]
        for item in accessed_apis
    ):
        raise ValueError("The app manifest must describe its use of UserDefaults")
    print(f"Verified Garden Ninja iOS {version} ({info.get('CFBundleVersion')}) and {len(manifests)} privacy manifests.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--build", help="Expected signed build number")
    parser.add_argument("--version", required=True, help="Expected iOS release version")
    args = parser.parse_args()
    try:
        verify(args.bundle, args.version, args.build)
    except (ValueError, plistlib.InvalidFileException) as error:
        parser.error(str(error))

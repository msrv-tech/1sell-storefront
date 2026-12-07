import argparse
from pathlib import Path
import subprocess
import tarfile
import tempfile

import yaml


VERSION = "0.1.36"
MEMBER = "contracts/http/core.openapi.yaml"
ROOT = Path(__file__).resolve().parents[1]
OPERATIONS = {
    "/agent-checkout/grants": ("post",),
    "/agent-checkout/grants/{grant_id}/revoke": ("post",),
    "/agent-checkout/quotes/{quote_id}": ("get",),
    "/agent-checkout/quotes/{quote_id}/confirm": ("post",),
    "/agent-checkout/quotes/{quote_id}/purchase": ("get", "post"),
    "/account/orders": ("get",),
}


def unpack_contract(path: Path, directory: Path) -> Path:
    with tarfile.open(path, "r:gz") as archive:
        members = {member.name: member for member in archive.getmembers() if member.isfile()}
        prefix = "contracts/" if MEMBER in members else ""
        entry = "http/core.openapi.yaml"
        if prefix + entry not in members:
            raise ValueError(f"{path} lacks {MEMBER}")
        for name, member in members.items():
            relative = Path(name.removeprefix(prefix))
            if relative.is_absolute() or ".." in relative.parts:
                raise ValueError(f"Invalid archive member {name}")
            if not name.startswith(prefix) or relative.parts[:1] not in (("http",), ("schemas",)):
                continue
            target = directory / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(member) as source:
                target.write_bytes(source.read())
    return directory / entry


def main() -> None:
    parser = argparse.ArgumentParser(description="Check the storefront's pinned Core OpenAPI contract")
    parser.add_argument("source", nargs="?", type=Path, help="local OpenAPI YAML or contracts .tar.gz")
    args = parser.parse_args()
    source = args.source or ROOT / MEMBER

    with tempfile.TemporaryDirectory() as temporary:
        directory = Path(temporary)
        contract = unpack_contract(source, directory) if source.name.endswith(".tar.gz") else source.resolve()
        document = yaml.safe_load(contract.read_bytes())
        if not isinstance(document, dict):
            raise ValueError(f"Expected an OpenAPI document in {source}")
        if document.get("openapi") != "3.0.3" or document.get("info", {}).get("version") != VERSION:
            raise ValueError(f"Expected Core OpenAPI {VERSION} (OpenAPI 3.0.3) in {source}")
        paths = document.get("paths", {})
        for route, methods in OPERATIONS.items():
            for method in methods:
                if method not in paths.get(route, {}):
                    raise ValueError(f"Missing operation {method.upper()} {route}")

        subprocess.run(
            ["npm", "exec", "--no", "--", "openapi-typescript", str(contract),
             "-o", str(directory / "core.d.ts")],
            cwd=ROOT,
            check=True,
        )
        print(f"Core OpenAPI {VERSION} verified from {source}")


if __name__ == "__main__":
    main()

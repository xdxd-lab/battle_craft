from pathlib import Path
from hashlib import sha256
import zipfile

root = Path(__file__).resolve().parent
expected = {
    "BattleCraft-v6-26-Safari-mouse-test.zip": "11e720e855046ee05e14311348fe7e1be89110282b940e4a5ebccf4da268e8e5",
    "BattleCraft-v6-26-Safari-test.zip": "94713c0cd7ae1fe7978f8b6c2153a5f4b0f3f7c5c82214a2f67ea0d97a7bc15d",
}
for name, wanted in expected.items():
    data = b"".join((root / (name + suffix)).read_bytes() for suffix in (".part-00", ".part-01"))
    if sha256(data).hexdigest() != wanted:
        raise SystemExit("SHA-256 mismatch: " + name)
    dest = root / name
    if dest.exists() and dest.read_bytes() != data:
        raise SystemExit("Refuse to overwrite: " + str(dest))
    if not dest.exists():
        dest.write_bytes(data)
    with zipfile.ZipFile(dest) as archive:
        if archive.testzip() is not None:
            raise SystemExit("Corrupt ZIP: " + name)
    print(wanted, name)

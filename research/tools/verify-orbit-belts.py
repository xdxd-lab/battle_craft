"""Verify actual delivered WebP dimensions and decoded longitude seam. Requires Pillow + NumPy."""
import sys
from pathlib import Path
from PIL import Image
import numpy as np

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dev02-four-seats/orbit-art')
for name in ('earth', 'volcanic', 'city', 'nebula'):
    tiers = {}
    for tier, size, limit in [('std', (2048, 512), 260000), ('max', (4096, 1024), 1000000)]:
        path = root / f'{name}-loop-{tier}.webp'
        with Image.open(path) as im:
            assert im.format == 'WEBP' and im.size == size, path
            assert path.stat().st_size <= limit, path
            rgb = np.asarray(im.convert('RGB'), dtype=np.int16)
            seam = np.abs(rgb[:, 0, :] - rgb[:, -1, :])
            internal = np.abs(np.diff(rgb, axis=1))
            # Compare the wrap jump to normal adjacent-column gradients. Also
            # bound the larger errors so a thin light stripe cannot average out.
            assert seam.mean() <= max(4.0, float(internal.mean()) * 2.8), (path, seam.mean(), internal.mean())
            assert np.quantile(seam, .99) <= 40, (path, np.quantile(seam, .99))
            print(f'{path.name}: {size[0]}x{size[1]}, {path.stat().st_size} bytes, '
                  f'seam mean {seam.mean():.2f} / typical {internal.mean():.2f}, p99 {np.quantile(seam, .99):.0f}')
            tiers[tier] = np.asarray(im.convert('RGB').resize((256, 64), Image.Resampling.BOX), dtype=np.int16)
    assert np.abs(tiers['std']-tiers['max']).mean() < 4, (name, 'tier mismatch')

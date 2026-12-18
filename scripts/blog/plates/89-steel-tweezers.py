"""Blog 89 cover: re-finish the tweezers in the isnad-lift prototype as steel.

    python scripts/blog/plates/89-steel-tweezers.py

Reads scripts/blog/plates/sources/89-isnad-lift-prototype.svg (the supplied
prototype, unchanged) and writes 89-isnad-lift.svg beside it. The page, the
ribbons, the label and every outline stay as drawn; only the steel and its
shadow are refinished:

  * the faces reflect a neutral studio, not a cyan one: dark, light and dark
    bands along the arm, warmed near the page where the paper bounces light;
  * each arm shows its thickness as a darker side wall, with a bright line
    where the bevel catches the light and a dark line along the lower edge;
  * the jaws taper to a polished facet with a few serrations in the nip;
  * the shadow is tight and dark where the tips touch the label and softens
    and fades toward the heel, which stands highest off the page;
  * the light at the cut edges, which read as a glow, is taken down.

The light comes from the upper right, as the ribbons' shadows already say.
render-89-isnad-lift.mjs turns the result into the PNG and the site's webp.
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "sources" / "89-isnad-lift-prototype.svg"
OUT = HERE / "sources" / "89-isnad-lift.svg"


def segments(d):
    """The commands of an absolute path as (command, numbers) pairs."""
    return [(c, [float(n) for n in re.findall(r"-?\d+\.?\d*(?:e-?\d+)?", a)])
            for c, a in re.findall(r"([MCLQZ])([^MCLQZ]*)", d)]


def halves(d):
    """An outline split at its rightmost point: the edge out and the edge back."""
    segs = [s for s in segments(d) if s[0] != "Z"]
    ends = [nums[-2] for _, nums in segs]
    turn = max(range(len(segs)), key=lambda i: ends[i])

    def text(part, start):
        out = [f"M{start[0]},{start[1]}"]
        for c, nums in part:
            out.append(c + " ".join(f"{nums[i]},{nums[i + 1]}" for i in range(0, len(nums), 2)))
        return " ".join(out)

    first = segs[0][1][:2]
    turn_pt = segs[turn][1][-2:]
    return text(segs[1:turn + 1], first), text(segs[turn + 1:], turn_pt)


def path_with_fill(svg, after, fill):
    i = svg.index(after)
    return re.search(r'<path d="([^"]+)" fill="' + re.escape(fill) + '"', svg[i:]).group(1)


def set_stops(svg, gid, stops):
    body = "\n".join(f'    <stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return re.sub(r'(<linearGradient id="' + gid + r'"[^>]*>)[\s\S]*?(</linearGradient>)',
                  lambda m: m.group(1) + "\n" + body + "\n  " + m.group(2), svg, count=1)


def main():
    svg = SOURCE.read_text(encoding="utf-8")

    near_face = path_with_fill(svg, 'inkscape:label="Near jaw and outer face"', "url(#near-satin)")
    near_wall = path_with_fill(svg, 'inkscape:label="Near jaw and outer face"', "url(#near-edge)")
    far_wall = path_with_fill(svg, 'inkscape:label="Far jaw and underside"', "url(#far-edge)")
    far_face = re.search(r'<clipPath id="far-face-clip">\s*<path d="([^"]+)"', svg).group(1)

    near_top, near_face_low = halves(near_face)
    _, near_wall_low = halves(near_wall)
    far_top, far_face_low = halves(far_face)
    _, far_wall_low = halves(far_wall)

    # Polished steel: a dark reflection of the room, a broad light band from
    # the window at upper right, a darker band, and paper-warm light at the
    # tip, where the arm is nearest the sheet.
    svg = set_stops(svg, "near-satin", [
        (0, "#b9ae9b", 1), (0.06, "#dcd6c9", 1), (0.17, "#7a7d7f", 1), (0.33, "#a9adae", 1),
        (0.48, "#eeeee9", 1), (0.58, "#b4b8b9", 1), (0.76, "#64696d", 1), (0.9, "#9aa0a2", 1), (1, "#555a5e", 1)])
    svg = set_stops(svg, "far-satin", [
        (0, "#8f8470", 1), (0.1, "#a7a296", 1), (0.3, "#5b5f62", 1), (0.52, "#979b9d", 1),
        (0.7, "#6d7276", 1), (0.88, "#4a4e52", 1), (1, "#3c4044", 1)])
    soft = [(0, "#f3eadb", 0.7), (0.3, "#eeede8", 0.72), (0.5, "#fbfaf5", 0.9), (0.74, "#d9dbd8", 0.55), (1, "#e2e3df", 0.62)]
    svg = set_stops(svg, "near-softbox", soft)
    svg = set_stops(svg, "far-softbox", [(o, c, round(a * 0.7, 2)) for o, c, a in soft])
    band = [(0, "#2b2b2c", 0.45), (0.2, "#303336", 0.6), (0.55, "#26292c", 0.7), (0.8, "#3a3d40", 0.6), (1, "#272a2d", 0.6)]
    svg = set_stops(svg, "near-reflected-band", band)
    svg = set_stops(svg, "far-reflected-band", band)
    # The side walls face away from the light.
    wall = [(0, "#5d554c", 1), (0.14, "#5a5650", 1), (0.4, "#383a3d", 1), (0.7, "#45484b", 1), (1, "#2c2f32", 1)]
    svg = set_stops(svg, "near-edge", wall)
    svg = set_stops(svg, "far-edge", wall)
    svg = set_stops(svg, "rolled-steel", [
        (0, "#4a4f53", 1), (0.28, "#a9adab", 1), (0.42, "#e6e3da", 1), (0.58, "#8b9093", 1), (0.8, "#3f4448", 1), (1, "#6d7173", 1)])

    defs = """
  <linearGradient id="steel-bevel" gradientUnits="userSpaceOnUse" x1="-9" y1="0" x2="530" y2="0">
    <stop offset="0" stop-color="#fff6e6" stop-opacity="0.95"/>
    <stop offset="0.35" stop-color="#ffffff" stop-opacity="0.55"/>
    <stop offset="0.52" stop-color="#ffffff" stop-opacity="0.95"/>
    <stop offset="0.75" stop-color="#e9ecec" stop-opacity="0.35"/>
    <stop offset="1" stop-color="#ffffff" stop-opacity="0.7"/>
  </linearGradient>
  <linearGradient id="jaw-facet" gradientUnits="userSpaceOnUse" x1="-9" y1="0" x2="60" y2="0">
    <stop offset="0" stop-color="#f4ecdc" stop-opacity="0.9"/>
    <stop offset="1" stop-color="#f4ecdc" stop-opacity="0"/>
  </linearGradient>
  <filter id="contact-shadow" x="-20%" y="-200%" width="140%" height="500%" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="1.4"/>
  </filter>
  <filter id="bevel-bloom" x="-5%" y="-200%" width="110%" height="500%" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="0.45"/>
  </filter>
"""
    svg = svg.replace("</defs>", defs + "</defs>", 1)

    def finish(top, face_low, wall_low, strength):
        teeth = " ".join(f"M{x},{y0} l1.6,{h}" for x, y0, h in [(-6, -1.1, 2.2), (-2.5, -1.4, 2.4), (1, -1.7, 2.6), (4.5, -2.0, 2.8), (8, -2.3, 3.0)])
        return f"""
    <g inkscape:label="Steel finish">
      <path d="{wall_low}" fill="none" stroke="#151719" stroke-width="0.9" stroke-linecap="round" opacity="{0.75 * strength:.2f}"/>
      <path d="{face_low}" fill="none" stroke="#f3efe6" stroke-width="0.7" stroke-linecap="round" opacity="{0.55 * strength:.2f}"/>
      <path d="{top}" fill="none" stroke="url(#steel-bevel)" stroke-width="1.6" stroke-linecap="round" opacity="{0.55 * strength:.2f}" filter="url(#bevel-bloom)"/>
      <path d="{top}" fill="none" stroke="url(#steel-bevel)" stroke-width="0.55" stroke-linecap="round" opacity="{strength:.2f}"/>
      <path d="M-9,-1.2 L40,-7.5 L40,-2.2 L-9,1.2Z" fill="url(#jaw-facet)" opacity="{0.0 if strength < 1 else 0.55}"/>
      <path d="{teeth}" fill="none" stroke="#2a2c2e" stroke-width="0.45" stroke-linecap="round" opacity="{0.6 * strength:.2f}"/>
    </g>
"""

    # The near jaw: finish inserted at the end of its transformed group.
    near_anchor = 'inkscape:label="Near jaw and outer face">'
    i = svg.index(near_anchor)
    j = svg.index('<path d="M-9,-4.7 L-9,-0.1 l.45,1.5', i)
    svg = svg[:j] + finish(near_top, near_face_low, near_wall_low, 1.0) + "    " + svg[j:]

    far_anchor = 'inkscape:label="Far jaw and underside">'
    i = svg.index(far_anchor)
    j = svg.index('<path d="M-9,1.58 L-9,5.18 l.45,1.2', i)
    svg = svg[:j] + finish(far_top, far_face_low, far_wall_low, 0.7) + "    " + svg[j:]

    # Shadow: dark and tight at the tips, softer and fainter up the arms.
    for jaw in ("far", "near"):
        svg = re.sub(rf'(<g mask="url\(#{jaw}-jaw-zone-0\)" opacity=")[\d.]+', r"\g<1>0.5", svg)
        svg = re.sub(rf'(<g mask="url\(#{jaw}-jaw-zone-1\)" opacity=")[\d.]+', r"\g<1>0.26", svg)
        svg = re.sub(rf'(<g mask="url\(#{jaw}-jaw-zone-2\)" opacity=")[\d.]+', r"\g<1>0.17", svg)
    contact = """
    <g inkscape:label="Contact at the tips">
      <ellipse cx="781" cy="226" rx="16" ry="3.2" transform="rotate(-23.15 781 226)" fill="#1e1a1c" opacity="0.55" filter="url(#contact-shadow)"/>
    </g>
"""
    k = svg.index('<g inkscape:label="Far Jaw">')
    svg = svg[:k] + contact + "    " + svg[k:]

    # The cut-edge light read as a glow.
    svg = re.sub(r'(<g id="halo"[^>]*>\s*<path [^>]*opacity=")[\d.]+', r"\g<1>0.25", svg)

    svg = svg.replace(
        "Steel laboratory tweezers pinch",
        "Polished steel tweezers, their thickness and bevels catching the light, pinch", 1)

    OUT.write_text(svg, encoding="utf-8")
    print(f"wrote {OUT.relative_to(HERE.parents[2])}")


if __name__ == "__main__":
    sys.exit(main())

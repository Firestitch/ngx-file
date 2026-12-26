/** The longest side an SVG is given: how large it is saved where no size is asked for */
const maxSide = 2048;
const pixels = { '': 1, px: 1, pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };

/**
 * The same SVG with a size of its own, in the shape it is drawn in. Many have
 * none, or an icon's, and a browser then has no size to crop or measure it by.
 * It is still an SVG, so it is sharp however far it is zoomed. One that cannot
 * be read is returned as it is.
 */
export async function sizeSvg(file: File): Promise<File> {
  const document = new DOMParser().parseFromString(await file.text(), 'image/svg+xml');
  const svg = document.documentElement as unknown as SVGSVGElement;

  if (svg.localName !== 'svg' || document.querySelector('parsererror')) {
    return file;
  }

  const viewBox = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const hasViewBox = viewBox.length === 4 && viewBox[2] > 0 && viewBox[3] > 0;
  // What a browser draws an SVG at that says nothing of its size
  const [, , boxWidth, boxHeight] = hasViewBox ? viewBox : [0, 0, 300, 150];
  const width = getPixels(svg.getAttribute('width'));
  const height = getPixels(svg.getAttribute('height'));
  const size = width && height ? { width, height } : { width: boxWidth, height: boxHeight };
  const scale = maxSide / Math.max(size.width, size.height);

  if (!hasViewBox) {
    svg.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`);
  }

  // A browser never lets a drawing with HTML in it be saved. Illustrator keeps its
  // own data in one, which nothing shows.
  svg.querySelectorAll('foreignObject').forEach((element) => element.remove());

  // A style's size would win over the attributes
  ['width', 'height', 'max-width', 'max-height'].forEach((name) => svg.style.removeProperty(name));
  svg.setAttribute('width', `${Math.max(1, Math.round(size.width * scale))}`);
  svg.setAttribute('height', `${Math.max(1, Math.round(size.height * scale))}`);

  return new File([new XMLSerializer().serializeToString(document)], file.name, { type: file.type });
}

/** A width or height in pixels, null for a share of the page or none */
function getPixels(length: string | null): number | null {
  const [, value, unit] = (length || '').trim().match(/^([\d.]+)([a-z]*)$/i) || [];

  return (Number(value) * pixels[unit?.toLowerCase()]) || null;
}

import type * as THREE from 'three';

interface Label {
  element: HTMLDivElement;
  position: THREE.Vector3;
  opacity: (p: number) => number;
  last: number;
}

/** HTML tags pinned to points in the scene. */
export function createLabels(
  container: HTMLElement,
  classes: Record<string, string | undefined>
) {
  const labels: Label[] = [];

  const tag = (
    text: string,
    position: THREE.Vector3,
    opacity: (p: number) => number,
    tone = ''
  ) => {
    const element = document.createElement('div');
    element.className = [classes.tag, classes[tone]].filter(Boolean).join(' ');
    element.textContent = text;
    container.append(element);
    labels.push({ element, position, opacity, last: -1 });
  };

  const place = (camera: THREE.Camera, p: number) => {
    const { clientWidth: width, clientHeight: height } = container;
    for (const label of labels) {
      let opacity = label.opacity(p);
      if (opacity > 0.01) {
        const { x, y, z } = label.position.clone().project(camera);
        if (z > 1 || Math.abs(x) > 1.2 || Math.abs(y) > 1.2) opacity = 0;
        else {
          label.element.style.transform = `translate(${(x * 0.5 + 0.5) * width}px,${(-y * 0.5 + 0.5) * height - 10}px) translate(-50%,-100%)`;
        }
      }
      if (Math.abs(opacity - label.last) > 0.01) {
        label.element.style.opacity = String(opacity);
        label.last = opacity;
      }
    }
  };

  const remove = () => {
    for (const label of labels) label.element.remove();
    labels.length = 0;
  };

  return { tag, place, remove };
}

export type Labels = ReturnType<typeof createLabels>;

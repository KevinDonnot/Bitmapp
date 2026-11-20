import { Delaunay } from "./delaunay/index.js";

onmessage = (event) => {
  const {
    data: { image_array, format_w, format_h, number, color_count },
  } = event;
  const points = new Float32Array(number * 2);
  const c = new Float32Array(number * 2);
  const s = new Float32Array(number);


  // Initialize the points using rejection sampling.
  for (let i = 0; i < number; ++i) {
    for (let j = 0; j < 30; ++j) {
      const x = (points[i * 2] = Math.floor(Math.random() * format_w));
      const y = (points[i * 2 + 1] = Math.floor(Math.random() * format_h));
      let gray = 1.0 - image_array[y * format_w + x];
      
      if (Math.random() < gray) {
        break;
      }
      
    }
  }

  const delaunay = new Delaunay(points);
  const voronoi = delaunay.voronoi([0, 0, format_w, format_h]);

  for (let k = 0; k < 100; ++k) {
    // Compute the weighted centroid for each Voronoi cell.
    c.fill(0);
    s.fill(0);

    let i = 0;
    for (let y = 0; y < format_h; ++y) {
      for (let x = 0; x < format_w; ++x) {
        let w = 1.0 - image_array[y * format_w + x];
        i = delaunay.find(x + 0.5, y + 0.5, i);

        s[i] += w;
        c[i * 2] += w * (x + 0.5);
        c[i * 2 + 1] += w * (y + 0.5);
      }
    }

    // Relax the diagram by moving points to the weighted centroid.
    // Wiggle the points a little bit so they don’t get stuck.
    const w = Math.pow(k + 1, -1) * 10;

    for (let i = 0; i < number; ++i) {
      const x0 = points[i * 2];
      const y0 = points[i * 2 + 1];
      const x1 = s[i] ? c[i * 2] / s[i] : x0,
        y1 = s[i] ? c[i * 2 + 1] / s[i] : y0;

      points[i * 2] = x0 + (x1 - x0) * 1.8 + (Math.random() - 0.5) * w;
      points[i * 2 + 1] = y0 + (y1 - y0) * 1.8 + (Math.random() - 0.5) * w;
    }

    postMessage([points, s, k]);
    voronoi.update();
  }

  postMessage([points, s, "done"]);

  close();
};

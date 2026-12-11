#version 300 es
precision highp float;
precision highp int;

/* {{ HELPER FUNCTIONS }} */

// AFFINE MAP OF process_uv(), COMPUTED ONCE PER DRAW (1 x 1 TEXTURE) INSTEAD OF IN EVERY VERTEX OF EVERY DOT:
//   VIEW PIXELS = xy * IMAGE UV + zw
// process_uv() IS AFFINE INSIDE THE OUTPUT ZONE (SCALE + OFFSET), SO THREE SAMPLES GIVE THE WHOLE MAP.
// THE DOTS VERTEX SHADER READS THIS TEXEL: THE ENGINE KEEPS THE ONLY DEFINITION OF THE VIEW (process_uv).

out vec4 fragColor;

void main() {
	vec2 canvas_size = vec2(canvas_width, canvas_height);
	vec2 zone_centre = vec2(output_zone.x + 0.5 * output_zone.z, canvas_height - output_zone.y - 0.5 * output_zone.w) / canvas_size;
	vec2 quarter = 0.25 * output_zone.zw / canvas_size;
	vec2 image_at_centre = process_uv(zone_centre);
	vec2 image_at_x = process_uv(zone_centre + vec2(quarter.x, 0.0));
	vec2 image_at_y = process_uv(zone_centre + vec2(0.0, quarter.y));
	vec2 image_per_view = vec2(image_at_x.x - image_at_centre.x, image_at_y.y - image_at_centre.y) / quarter;
	fragColor = vec4(canvas_size / image_per_view, canvas_size * (zone_centre - image_at_centre / image_per_view));
}

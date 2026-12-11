#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

/* {{ HELPER FUNCTIONS }} */

// DRAWS THE DOTS DIRECTLY IN VIEW COORDINATES, BLACK ON WHITE, WITHOUT ANTI-ALIASING.
// NOTHING IS DRAWN AT THE RESOLUTION OF THE SIMULATION: THE POSITION AND THE SIZE OF EVERY DOT ARE TRANSFORMED BY THE VIEW
// (PAN / ZOOM / OUTPUT ZONE). DOTS OUTSIDE OF THE VIEW ARE CULLED HERE: WHEN ZOOMED IN, ONLY THE VISIBLE ONES COST A RASTERISED PRIMITIVE.
//
// HYBRID: TWO DRAWS OVER THE SAME DOTS (uniform pass_mode), EACH DOT IS DRAWN BY EXACTLY ONE OF THEM.
//  pass_mode 0: gl_POINTS, drawArrays(POINTS, 0, count)             THE DOT IS gl_VertexID. 1 VERTEX, 1 PRIMITIVE: THE CHEAPEST.
//  pass_mode 1: NON-INSTANCED TRIANGLE, drawArrays(TRIANGLES, 0, 3 * count)   THE DOT IS gl_VertexID / 3. THE TRIANGLE IS CIRCUMSCRIBED TO THE DISK.
// A DOT GOES TO THE POINT PASS WHEN ITS DIAMETER FITS IN THE POINT SIZE LIMIT OF THE GPU (ALIASED_POINT_SIZE_RANGE: WebGL ONLY
// GUARANTEES 1; 64 ON APPLE M1/M2). LARGER DOTS GO TO THE TRIANGLE PASS, WHICH THE SCREEN ONLY DRAWS WHEN SUCH DOTS EXIST.
// SOME DRIVERS DROP A POINT WHOSE CENTRE IS OUTSIDE OF THE CLIP VOLUME, EVEN IF PART OF IT IS VISIBLE: THE SCREEN ENLARGES THE VIEWPORT BY
// viewport_margin PX ON EVERY SIDE (gl.viewport(-m, -m, W + 2m, H + 2m)) AND THE POSITIONS ARE MAPPED ACCORDINGLY, SO THE CENTRE OF
// EVERY DOT THAT TOUCHES THE VIEW IS INSIDE OF THE CLIP VOLUME. THE PIXELS (gl_FragCoord) ARE NOT CHANGED.
//
// THE VIEW (process_uv, AFFINE) IS READ FROM A 1 x 1 TEXTURE COMPUTED ONCE BY voronoi_gpu_viewmap.frag.

uniform sampler2D seeds;      // (X, Y, MASS, CONE RADIUS) PER SEED, IN SIMULATION PIXELS
uniform sampler2D view_map;   // TEXEL (0, 0): VIEW PIXELS = xy * IMAGE UV + zw
uniform int pass_mode;        // 0: POINTS   1: TRIANGLES
uniform int seed_tex_width;
uniform vec2 sim_size;
uniform float max_point_size; // LARGEST DIAMETER DRAWN AS A POINT (ALIASED_POINT_SIZE_RANGE[1], OR LESS)
uniform float viewport_margin;// PX: THE VIEWPORT IS ENLARGED BY THIS MARGIN ON EVERY SIDE (THE CLIP VOLUME TOO), SEE draw_dots
uniform float dot_amount;
uniform float size_modulation;
uniform float size_adjust;

out vec2 unit_pos;            // TRIANGLE PASS: POSITION IN HALF-SIDES (THE DISK TOUCHES THE INCIRCLE OF RADIUS 1)
flat out float disc_ratio;    // RADIUS OF THE DISK / HALF OF THE SIDE OF THE PRIMITIVE (<= 1)
flat out float border;        // 1 WHEN THE DOT MAY CROSS THE BORDER OF THE IMAGE (ONLY THOSE TEST process_uv IN THE FRAGMENT SHADER)

const float reference_size = 2000.0;   // THE DOT SIZES OF THE ORIGINAL SCREEN ARE EXPRESSED FOR A 2000 PX LONG SIDE
const float edge_margin = 0.05;        // PX: THE PRIMITIVE ONLY HAS TO COVER THE PIXEL CENTRES OF THE DISK

void main() {
	vec4 view = texelFetch(view_map, ivec2(0), 0);
	int id = (pass_mode == 0) ? gl_VertexID : gl_VertexID / 3;

	vec4 seed = texelFetch(seeds, ivec2(id % seed_tex_width, id / seed_tex_width), 0);
	vec2 centre_px = view.zw + (seed.xy / sim_size) * view.xy;

	// RADIUS IN VIEW PIXELS: radius_reference / reference_size * (LONG SIDE OF THE IMAGE IN VIEW PIXELS)
	float sim_long_side = max(sim_size.x, sim_size.y);
	float long_side_px = (sim_size.x >= sim_size.y) ? abs(view.x) : abs(view.y);
	float radius = (size_modulation > 0.5)
		? sqrt(seed.z) * (size_adjust * long_side_px / (1.6 * sim_long_side))     // = sqrt(mass * (ref / L)^2) * size_adjust / 1.6 / ref * long_side_px
		: sqrt(100000.0 / max(floor(dot_amount), 1.0)) * 1.7 * size_adjust / reference_size * long_side_px;

	// ---- CULLING: A DOT OUTSIDE OF THE VIEW IS CLIPPED (Z OUTSIDE OF THE CLIP VOLUME)
	float margin = radius + 2.0;
	bool visible = radius > 0.0
		&& centre_px.x > -margin && centre_px.x < canvas_width + margin
		&& centre_px.y > -margin && centre_px.y < canvas_height + margin;

	// ---- PASS OF THE DOT: POINT WHEN IT FITS THE POINT SIZE LIMIT AND ITS CENTRE IS INSIDE OF THE ENLARGED VIEWPORT (1 PX OF SAFETY)
	float half_size = radius + edge_margin;
	bool as_point = 2.0 * half_size <= max_point_size
		&& centre_px.x >= 1.0 - viewport_margin && centre_px.x <= canvas_width - 1.0 + viewport_margin
		&& centre_px.y >= 1.0 - viewport_margin && centre_px.y <= canvas_height - 1.0 + viewport_margin;

	if (!visible || as_point != (pass_mode == 0)) {
		gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
		gl_PointSize = 1.0;
		unit_pos = vec2(0.0);
		disc_ratio = 0.0;
		border = 0.0;
		return;
	}

	// IMAGE RECTANGLE IN VIEW PIXELS: A DOT FULLY INSIDE IT NEVER NEEDS THE PER-FRAGMENT TEST
	vec2 corner_b = view.zw + view.xy;
	vec2 rect_min = min(view.zw, corner_b);
	vec2 rect_max = max(view.zw, corner_b);
	border = (centre_px.x - margin < rect_min.x || centre_px.y - margin < rect_min.y
	       || centre_px.x + margin > rect_max.x || centre_px.y + margin > rect_max.y) ? 1.0 : 0.0;

	if (pass_mode == 0) {
		// POINT: AT LEAST 1 PX (MINIMUM OF THE GPU): THE DISK IS CALIBRATED ON THE SIZE ACTUALLY APPLIED
		half_size = max(half_size, 0.5);
		unit_pos = vec2(0.0);
		disc_ratio = min(radius / half_size, 1.0);
		gl_Position = vec4((centre_px + viewport_margin) / (vec2(canvas_width, canvas_height) + 2.0 * viewport_margin) * 2.0 - 1.0, 0.0, 1.0);
		gl_PointSize = 2.0 * half_size;
	} else {
		// EQUILATERAL TRIANGLE CIRCUMSCRIBED TO THE DISK (INCIRCLE RADIUS = half_size)
		int corner_id = gl_VertexID - 3 * id;
		vec2 corner = (corner_id == 0) ? vec2(0.0, 2.0) : (corner_id == 1 ? vec2(-1.7320508, -1.0) : vec2(1.7320508, -1.0));
		unit_pos = corner;
		disc_ratio = radius / half_size;
		gl_Position = vec4((centre_px + corner * half_size + viewport_margin) / (vec2(canvas_width, canvas_height) + 2.0 * viewport_margin) * 2.0 - 1.0, 0.0, 1.0);
	}
}

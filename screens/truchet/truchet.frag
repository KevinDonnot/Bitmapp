#version 300 es
precision mediump float;

// TRUCHET SCREEN: EACH CELL HOLDS TWO QUARTER CIRCLES WHOSE ORIENTATION IS RANDOM. THE IMAGE GRAY LEVEL
// SETS THE THICKNESS OF THE ARCS. https://www.shadertoy.com/view/WXj3DK

uniform sampler2D image;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float cell_frequency_scale = 0.03;

// RANDOM VALUE IN [0, 1) ATTACHED TO A CELL (HASH WITHOUT SINE).
float cell_random(vec2 cell_center) {
	vec4 hash_state = fract(vec4(cell_center.xyxy) * vec4(.1031, .1030, .0973, .1099));
	hash_state += dot(hash_state, hash_state.wzxy + 33.33);
	return fract((hash_state.x + hash_state.y) * hash_state.z);
}

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	// GRID COORDINATES: ONE UNIT = ONE CELL. COS AND SIN OF THE SCREEN ANGLE ARE COMPUTED ONCE.
	// THE ROTATED COORDINATE (CELL_COORD * GRID_ROTATION) IS DELIBERATELY WRITTEN AT EACH USE INSTEAD OF
	// BEING STORED: A SHARED PRODUCT IS COMPILED WITHOUT FUSED MULTIPLY-ADD AND CHANGES THE RESULT BY ONE ULP,
	// WHICH FLIPS A FEW PIXELS COMPARED TO THE ORIGINAL.
	mat2 grid_rotation = rotation_matrix(screen_angle);
	vec2 cell_coord = image_uv * ruling * format * cell_frequency_scale;
	vec2 cell_origin = floor(cell_coord * grid_rotation);

	// TWO CIRCLES CENTRED ON OPPOSITE CORNERS OF THE CELL; THE RANDOM ORIENTATION PICKS WHICH DIAGONAL.
	vec2 circle_1_center = cell_origin;
	vec2 circle_2_center = cell_origin + 1.;
	if (cell_random(cell_origin + .5 + float(color_id) * 0.1) < .5) {
		circle_1_center = cell_origin + vec2(1, 0);
		circle_2_center = cell_origin + vec2(0, 1);
	}

	vec2 to_circle_1 = cell_coord * grid_rotation - circle_1_center;
	vec2 to_circle_2 = cell_coord * grid_rotation - circle_2_center;
	float distance_1 = length(to_circle_1);
	float distance_2 = length(to_circle_2);

	// HALF OF THE INK AMOUNT, REMAPPED TO THE ARC THICKNESS.
	float arc_thickness = (1. - texture(image, image_uv).r) / 2.;
	arc_thickness = remap_range(arc_thickness, 0., 1., 0.02, 1.02);

	// SIGNED DISTANCE TO THE ARC OF EACH CIRCLE (ARC OF RADIUS 0.5 AND HALF-WIDTH ARC_THICKNESS).
	float signed_distance_1 = min(distance_1 - .5 + arc_thickness, -(distance_1 - .5 - arc_thickness));
	float signed_distance_2 = min(distance_2 - .5 + arc_thickness, -(distance_2 - .5 - arc_thickness));

	float coverage = smoothstep(0., .05, signed_distance_1) + smoothstep(0., .05, signed_distance_2);

	fragColor = 1. - step(0.5, coverage);
}

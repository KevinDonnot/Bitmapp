#version 300 es
precision mediump float;


uniform sampler2D image, custom_pattern;
uniform float ruling, randomness_position, deform, rotation;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;

in vec2 uv;
out vec4 fragColor;


///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform int color_count, color_id;
///////////////////////
/* {{ HELPER FUNCTIONS }} */



void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
    screen_angle = -screen_angle;

	if (uv_coord.x > 0.0) {
	

		//////////////////////////////////////////
		vec2 p = (uv_coord-.5) * ruling * format/inch_to_mm;

		p *= rot(screen_angle);
		//////////////////////////////////////////
		// image coordinates
		vec2 q = p;
		vec2 grid = ceil(q);

		if (deform > 0.5) {
			q = grid - 0.5;
		}

		q = q*rot(-screen_angle)*inch_to_mm/ruling/format+.5;

		// image sample
		gris = 1. - texture(image, q).r;
		gris *= 0.5;

		// grid
		vec2 cell = fract(p)-.5;
		cell += (hash22(grid)-.5)*(.5-gris) * randomness_position * 2.;
		
		float trame = max(abs(cell.x), abs(cell.y))-gris; // square
		gris = step(0., trame);
	
	}
	
	fragColor = vec4(vec3(gris), 1.0);

}
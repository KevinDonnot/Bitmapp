#version 300 es
precision mediump float;

uniform sampler2D image;
uniform float rows, columns;

///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
///////////////////////

uniform int color_count, color_id;
uniform float ruling, elipse_angle;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;

in vec2 uv;
out float fragColor;

#define inch_to_mm 25.4
#define magic_proportion 6.28318530718 // 2 PI

/* {{ HELPER FUNCTIONS }} */
/* vec2 process_uv(vec2 uv) -> return a transformed UV value for panzoom */

float elliptic = 1.;

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = -screen_angle + 1.57079632679;

	if (uv_coord.x > 0.0) {

   		gris = texture(image, uv_coord).r;
   				
		vec2 p = uv_coord * format/inch_to_mm * magic_proportion;
		
		// pattern
		float cos1 = 0.275 * cos((p.x * sin(screen_angle) + p.y * cos(screen_angle)) * ruling);
		float cos2 = 0.275 * cos((p.x * cos(screen_angle) - p.y * sin(screen_angle)) * ruling);
		
		vec2 elipse = vec2(1.-max(0., elliptic), 1.-max(0., -elliptic));
		float trame = cos1 * elipse.x + cos2 * elipse.y;

		trame *= 2. - (1. - elliptic);
		trame *= 0.895;
		trame += 0.5;

		gris = step(1., gris+trame);
		//gris = trame;
	}
	
	fragColor = gris;

}
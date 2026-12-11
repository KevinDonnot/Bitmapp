#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

/* {{ HELPER FUNCTIONS }} */

// BLACK DISK ON WHITE PAPER, NO ANTI-ALIASING AND NO BLENDING: A FRAGMENT INSIDE THE DISK WRITES 0, THE OTHERS ARE DISCARDED.
// THE UNION OF THE DISKS NEEDS NO BLENDING (EVERY DOT WRITES THE SAME VALUE).
// THE POSITION IN HALF-SIDES OF THE PRIMITIVE COMES FROM gl_PointCoord (POINT PASS: (gl_PointCoord - 0.5) * 2) OR FROM THE
// INTERPOLATED unit_pos (TRIANGLE PASS); THE DISK IS dot(p, p) <= disc_ratio^2 (NO SQUARE ROOT).

uniform int pass_mode;        // 0: POINTS   1: TRIANGLES
in vec2 unit_pos;
flat in float disc_ratio;
flat in float border;
out float fragColor;

void main() {
	// THE VIEW DECIDES WHAT IS PART OF THE IMAGE (SAME process_uv() AS THE OTHER SCREENS): ONLY FOR THE DOTS CROSSING THE BORDER
	if (border > 0.5) {
		vec2 image_uv = process_uv(gl_FragCoord.xy / vec2(canvas_width, canvas_height));
		if (!is_inside_image(image_uv) || image_uv.x > 1.0 || image_uv.y < 0.0 || image_uv.y > 1.0) {
			discard;
		}
	}
	vec2 p = (pass_mode == 0) ? (gl_PointCoord - 0.5) * 2.0 : unit_pos;
	if (dot(p, p) > disc_ratio * disc_ratio) {
		discard;
	}
	fragColor = 0.0;
}

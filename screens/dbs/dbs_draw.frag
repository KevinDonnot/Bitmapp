#version 300 es
precision mediump float;

// DIRECT BINARY SEARCH (DBS) DISPLAY STEP
// WHITE (1.0) IFF THE DST COUNTER IN FEEDBACK.R IS EXACTLY 1, AS IN dither_dbs.c.

uniform sampler2D feedback;

in vec2 uv;
out float fragColor;

void main() {
	float d = texture(feedback, uv).r;
	fragColor = (abs(d - 1.0) < 0.5) ? 1.0 : 0.0;
}

#version 300 es
precision mediump float;

// DISPLAY PASS OF THE ERROR DIFFUSION: COPIES THE RESULT COMPUTED BY THE WORKER.

uniform sampler2D image;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

void main() {
	fragColor = texture(image, uv).r;
}

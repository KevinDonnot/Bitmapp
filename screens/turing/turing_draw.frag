#version 300 es
precision mediump float;

// TURING PATTERN, DISPLAY STEP: TURNS THE SIMULATED CONCENTRATION OF CHEMICAL B INTO A BLACK AND WHITE RESULT,
// AFTER SUBTRACTING THE IMAGE SO THAT DARK AREAS OF THE IMAGE STAY FILLED.

uniform sampler2D image, feedback;

in vec2 uv;
out float fragColor;

void main() {
	float image_gray = texture(image, uv).r;
	float concentration_b = texture(feedback, uv).g;

	float output_value = concentration_b - 0.7 * image_gray;
	output_value *= 15.0;

	fragColor = 1.0 - output_value;
}

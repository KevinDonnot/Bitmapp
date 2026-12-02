#version 300 es
precision mediump float;

// VIEWPORT VERTEX SHADER: POSITION IN CLIP SPACE, TEXTURE COORDINATES (COORD) PASSED ON AS UV.

in vec2 position, coord;
out vec2 uv;

void main() {
	uv = coord;
	gl_Position = vec4(position, 0, 1.0);
}

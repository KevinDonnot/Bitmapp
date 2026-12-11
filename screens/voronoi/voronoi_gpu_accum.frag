#version 300 es
precision highp float;

flat in vec4 payload;
layout(location = 0) out vec4 fragColor;

void main() {
	fragColor = payload;
}

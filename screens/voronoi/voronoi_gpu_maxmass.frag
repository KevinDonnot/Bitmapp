#version 300 es
precision highp float;
flat in float mass;
out float fragColor;
void main() {
	fragColor = mass;
}

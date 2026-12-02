#version 300 es
precision mediump float;

in vec2 uv;
out float fragColor;

uniform sampler2D image;

void main() {
    fragColor = texture(image, uv).r;
}

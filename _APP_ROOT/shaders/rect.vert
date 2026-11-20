#version 300 es
precision mediump float;

in vec3 position;
out vec2 uv;
out vec4 glPos;

void main() {
    uv = position.xy * 0.5 + 0.5;
    glPos = vec4(position.x, position.y, position.z, 1.0);
    gl_Position = vec4(position, 1.0);
}
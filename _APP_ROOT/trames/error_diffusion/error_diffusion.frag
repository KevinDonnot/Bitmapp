#version 300 es
precision mediump float;

in vec2 uv;
out float fragColor;

uniform sampler2D image;
///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform float color_id;
uniform int color_count;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

void main() {
    fragColor = texture(image, uv).r;
}

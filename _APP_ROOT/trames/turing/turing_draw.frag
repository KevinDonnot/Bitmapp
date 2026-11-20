#version 300 es
precision mediump float;

in vec2 uv;
out float fragColor;

uniform sampler2D image, feedback;
uniform int color_count;
uniform vec2 resolution, format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;

void main() {   


  float gris = -1.0;
  float img = texture(image, uv).r;
  float frame = texture(feedback, uv).g;


  gris = frame-0.7*img;
  gris *= 15.0;
  //gris -= 0.1;
  
  gris = 1.0 - gris;


  fragColor = gris;

}
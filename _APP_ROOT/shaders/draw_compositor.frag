#version 300 es
precision mediump float;

in vec2 uv;
out vec3 fragColor;

uniform sampler2D image0;
uniform sampler2D image1;
uniform sampler2D image2;
uniform sampler2D image3;
uniform int color_count;
uniform float background_grey;


// COLORS FROM FOGRA39 SIMULATION IN PHOTOSHOP
const vec3 cmyk_table[16] = vec3[16](
    vec3(1.0, 1.0, 1.0),                               // white
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(1.0, 0.9294117647, 0.0),                      // yellow
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(0.76862745098, 0.0, 0.47843137254),           // magenta
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(0.76078431372, 0.05490196078, 0.10196078431), // red
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(0.0, 0.61568627451, 0.87843137254),           // cyan
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(0.15686274509, 0.58431372549, 0.28235294117), // green
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(0.19607843137, 0.16862745098, 0.50196078431), // purple
    vec3(0.0, 0.0, 0.0),                               // black
    vec3(0.20784313725, 0.20784313725, 0.20784313725), // soft black
    vec3(0.0, 0.0, 0.0));                              // black


void main() {
    // IF COLOR OF FIRST ENGINE IS -1, THEN APPLY GENERIC BACKGROUND
    float color0 = texture(image0, uv).r;
    if (color0 == -1.0) {
        fragColor = vec3(background_grey);
    } else {
        if (color_count == 1) {
           float black = color0;
           fragColor = vec3(black);

        } else if (color_count == 3) {
            float r = color0;
            float g = texture(image1, uv).r;
            float b = texture(image2, uv).r;
            fragColor = vec3(r, g, b);

        } else if (color_count == 4) {
            float c = 1. - color0;
            float m = 1. - texture(image1, uv).r;
            float y = 1. - texture(image2, uv).r;
            float k = 1. - texture(image3, uv).r;
            fragColor = cmyk_table[int(c*8.0 + m*4.0 + y*2.0 + k)];
        }
    }
    

}


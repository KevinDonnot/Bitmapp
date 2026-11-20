#version 300 es
precision mediump float;


in vec2 uv;
out float fragColor;

uniform sampler2D image;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform vec2  format;
uniform int color_count;

//////////////////////////////////
/* {{ HELPER FUNCTIONS }} */



////////////////////////////////
// BICUBIC LAGRANGE INTERPOLATION
// https://www.shadertoy.com/view/MllSzX

float c_x0 = -1.0;
float c_x1 =  0.0;
float c_x2 =  1.0;
float c_x3 =  2.0;
    
//=======================================================================================
vec3 CubicLagrange (vec3 A, vec3 B, vec3 C, vec3 D, float t) {
    return
        A * 
        (
            (t - c_x1) / (c_x0 - c_x1) * 
            (t - c_x2) / (c_x0 - c_x2) *
            (t - c_x3) / (c_x0 - c_x3)
        ) +
        B * 
        (
            (t - c_x0) / (c_x1 - c_x0) * 
            (t - c_x2) / (c_x1 - c_x2) *
            (t - c_x3) / (c_x1 - c_x3)
        ) +
        C * 
        (
            (t - c_x0) / (c_x2 - c_x0) * 
            (t - c_x1) / (c_x2 - c_x1) *
            (t - c_x3) / (c_x2 - c_x3)
        ) +       
        D * 
        (
            (t - c_x0) / (c_x3 - c_x0) * 
            (t - c_x1) / (c_x3 - c_x1) *
            (t - c_x2) / (c_x3 - c_x2)
        );
}

//=======================================================================================
vec3 BicubicLagrangeTextureSample (vec2 P) {
    
    #define c_onePixel_x  (1.0 / format.x)
    #define c_twoPixels_x  (2.0 / format.x)
    #define c_onePixel_y  (1.0 / format.y)
    #define c_twoPixels_y  (2.0 / format.y)


    vec2 pixel = P * format + 0.5;
    
    vec2 frac = fract(pixel);
    pixel = floor(pixel) / format - vec2(c_onePixel_x/2.0, c_onePixel_y/2.0);
    
    vec3 C00 = texture(image, pixel + vec2(-c_onePixel_x ,-c_onePixel_y)).rgb;
    vec3 C10 = texture(image, pixel + vec2( 0.0        ,-c_onePixel_y)).rgb;
    vec3 C20 = texture(image, pixel + vec2( c_onePixel_x ,-c_onePixel_y)).rgb;
    vec3 C30 = texture(image, pixel + vec2( c_twoPixels_x,-c_onePixel_y)).rgb;
    
    vec3 C01 = texture(image, pixel + vec2(-c_onePixel_x , 0.0)).rgb;
    vec3 C11 = texture(image, pixel + vec2( 0.0        , 0.0)).rgb;
    vec3 C21 = texture(image, pixel + vec2( c_onePixel_x , 0.0)).rgb;
    vec3 C31 = texture(image, pixel + vec2( c_twoPixels_x, 0.0)).rgb;    
    
    vec3 C02 = texture(image, pixel + vec2(-c_onePixel_x , c_onePixel_y)).rgb;
    vec3 C12 = texture(image, pixel + vec2( 0.0        , c_onePixel_y)).rgb;
    vec3 C22 = texture(image, pixel + vec2( c_onePixel_x , c_onePixel_y)).rgb;
    vec3 C32 = texture(image, pixel + vec2( c_twoPixels_x, c_onePixel_y)).rgb;    
    
    vec3 C03 = texture(image, pixel + vec2(-c_onePixel_x , c_twoPixels_y)).rgb;
    vec3 C13 = texture(image, pixel + vec2( 0.0        , c_twoPixels_y)).rgb;
    vec3 C23 = texture(image, pixel + vec2( c_onePixel_x , c_twoPixels_y)).rgb;
    vec3 C33 = texture(image, pixel + vec2( c_twoPixels_x, c_twoPixels_y)).rgb;    
    
    vec3 CP0X = CubicLagrange(C00, C10, C20, C30, frac.x);
    vec3 CP1X = CubicLagrange(C01, C11, C21, C31, frac.x);
    vec3 CP2X = CubicLagrange(C02, C12, C22, C32, frac.x);
    vec3 CP3X = CubicLagrange(C03, C13, C23, C33, frac.x);
    
    return CubicLagrange(CP0X, CP1X, CP2X, CP3X, frac.y);
}





//=======================================================================================
void main() {

    float gris = -1.0;

    vec2 uv_coord = process_uv(uv);
    //uv_coord.x -= 1.;

    if (uv_coord.x > 0.0) {
        float valeur_texture = BicubicLagrangeTextureSample(uv_coord).r;
        gris = 1.0 - step(valeur_texture, 0.5);
        
        /*if (color_count == 4) {
            gris = 1.0-gris;
        }*/
    }

    /*
    gris = texture(image, uv_coord).r;
    if (gris > 0.5) {
        gris = 1.;
    } else {
        gris = 0.;
    }*/

    //gris = texture(image, uv_coord).r;
    fragColor = gris;
}
















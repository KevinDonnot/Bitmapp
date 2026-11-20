#version 300 es
precision mediump float;

uniform sampler2D image;
uniform sampler2D lut;
uniform sampler2D linearisation;
uniform sampler2D dot_compensation;
uniform float ruling;
uniform int color_count;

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

///////////////////////
/* {{ HELPER FUNCTIONS }} */

in vec2 uv;
out float fragColor;
#define magic_ruling 40.0 
#define max_detail 200.0 // détails max en lpi

void main() {

    float physical_ruling = max(ruling, 1.0) * format.x / magic_ruling;
    float lod = log2(max_detail / physical_ruling);
    lod = max(0.0, lod);

    float max_lod = floor(log2(max(
        float(textureSize(image, 0).x),
        float(textureSize(image, 0).y)
    )));

    lod = clamp(lod, 0.0, max_lod);

    if (ruling < 5.) {
        lod = 0.0;
    }
    //lod = 0.0;
    float gray = textureLod(image, uv, lod).r;


    
    //float gray = texture(image, uv).r;

        if (color_count == 4) {
            gray = 1.0 - gray;
        }

        float lut_gray = gray;
        

        if (color_count == 4) {
           lut_gray = lut_gray - (lut_gray - texture(linearisation, vec2(gray, 0)).r);
        } else {
            lut_gray = texture(linearisation, vec2(gray, 0)).r;
        }


        // CALCUL DOT GAIN COMPENSATION EN FONCTION DE LA LINÉATURE
        float compensation_max = texture(dot_compensation, vec2(lut_gray, 0)).r;
        float taux_compensation = ruling/   175.; // REFERENCE 175 LPI DE MEDIA GRAPHIC
        float max_diff = compensation_max-lut_gray;
        float compensation = lut_gray+(max_diff*taux_compensation);

        if (color_count == 4) {
            lut_gray = lut_gray - (lut_gray - compensation);
        } else {
            lut_gray = compensation;
        }


        if (gray >= 0.995) {
          lut_gray = 1.0;
        } else if (gray <= 0.005) {
          lut_gray = 0.0;
        }

        int int_gray = int(floor(lut_gray*255.));
        //lut_gray = texture(lut, vec2(lut_gray, 0)).r;
        lut_gray = texelFetch(lut, ivec2(int_gray, 0), 0).r;

    

        gray = lut_gray;
    //}

    fragColor = gray;
}
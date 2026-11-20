#version 300 es
precision mediump float;

uniform sampler2D image;
uniform sampler2D permutation_default;
uniform sampler2D custom_patterns_map;

uniform float ruling, angle, grid_structure, custom_patterns;
uniform float custom_patterns_map_steps;

in vec2 uv;
out float fragColor;


///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform int color_count;
///////////////////////
/* {{ HELPER FUNCTIONS }} */


float get_atlas_value(sampler2D map_image, float gris, vec2 p, float etapes) {
  // FIND ATLAS WIDTH (SQUARE)
  float atlas_w = ceil(sqrt(etapes));
  
  // POSITION ON ATLAS
  float pattern_id = floor(gris * etapes * 0.99);
  p = fract(p) + vec2(mod(pattern_id, atlas_w), floor(pattern_id / atlas_w));
  p /= atlas_w;

  float map_value = texture(map_image, p).r;
  map_value *= 2.;
  return map_value;
}



void main() {

  float gris = -1.0;
  vec2 uv_coord = process_uv(uv);
  float screen_angle = -angle;


  if (uv_coord.x > 0.0) {

        ///////////////////////////////
        ///////////////////////////////
        // TRAME      
        vec2 p = (uv_coord-.5) * ruling *format/inch_to_mm * rot(screen_angle);

        // FIND IMAGE COORDINATES FROM UV
        vec2 q = ceil(p) - 0.5;
        q = q*rot(angle)/ruling/format*inch_to_mm + .5;

        vec2 uv_pixel = q;

	      gris = 1.-texture(image, q).r;
        float valeur_source = 1. - gris;
        
        // GET GRAY FROM PATTERN
        float trame = 0.0;
        if (custom_patterns < 1.0) {
          trame = get_atlas_value(permutation_default, gris, p, 13.0);
        } else if (custom_patterns < 2.0) {
          trame = get_atlas_value(custom_patterns_map, gris, p, custom_patterns_map_steps);
        }


        //gris = trame;
        gris = 1.0 - step(trame, 0.5);

         // RAMENER AU NOIR ET BLANC_PUR
        if (valeur_source <= 0.005) {
          gris = 0.;
        } if (valeur_source >= 0.995) {
          gris = 1.;
        }
        
     }
   


  fragColor = gris;
}
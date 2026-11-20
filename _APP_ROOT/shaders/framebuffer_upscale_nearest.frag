#version 300 es
precision mediump float;



uniform sampler2D image;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform vec2 format;
uniform int color_count;


uniform float fusion;

in vec2 uv;
out float fragColor;



//////////////////////////////////
/* {{ HELPER FUNCTIONS }} */




void main() {

   float gris = -1.0;
   vec2 uv_coord = process_uv(uv);
   //uv_coord.x -= 1.;
   float flou = fusion * 0.8;

   if (uv_coord.x > 0.0) {

      float valeur_texture = 0.;
      if (fusion > 0.0) {
         valeur_texture = blured_texture_fort(image, uv_coord, flou, 16., 16.);
      } else {
         valeur_texture = texture(image, uv_coord).r;
      }
      gris = 1.0 - step(valeur_texture, 0.5);

      /*if (color_count == 4) {
         gris = 1.0-gris;
      }*/
   }

   
   fragColor = gris;
   
    
}
















#version 300 es
precision mediump float;




uniform sampler2D image;
uniform sampler2D mask;
uniform vec2 resolution;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;


in vec2 uv;
out float fragColor;
///////////////////////
/* {{ HELPER FUNCTIONS }} */


#define magic_number 0.03

//https://www.shadertoy.com/view/WXj3DK

// naive implementation of truchet pattern.
// using smootherstep() reduces discontinuities interpolating attributes between cells

vec4 hash42(vec2 p) {
	vec4 p4 = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099));
    p4 += dot(p4, p4.wzxy+33.33);
    return fract((p4.xxyz+p4.yzzw)*p4.zywx);
}

float smootherstep01(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6. - 15.) + 10.);
}




void main() {


   	vec2 uv_coord = process_uv(uv);
    float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
    screen_angle = -screen_angle;
    
    if (uv_coord.x > 0.0) {

      vec2 cellPos = uv_coord * ruling * format * magic_number;
      vec2 cellOrig = floor(cellPos * rot(screen_angle)); // cell size 1 for efficiency.
      
      // positions of some points in the cell.
      vec2 top = cellOrig + vec2(.5,0);
      vec2 left = cellOrig + vec2(0,.5);
      vec2 bottom = cellOrig + vec2(.5,1);
      vec2 right = cellOrig + vec2(1,.5);

      // default cell configuration
      vec2 o1 = cellOrig; // origin of circle 1
      vec2 o2 = cellOrig+1.; // origin of circle 2
      vec2 o1p1 = top; // clockwise circle points
      vec2 o1p2 = left;
      vec2 o2p1 = bottom;
      vec2 o2p2 = right;
      // for calculating position along circle we just calculate angle and offset quadrant into 0-1 window.
      // you could theoretically just do fract(atan()) but it produces glitches.
      float angleOffset1 = 0.;
      float angleOffset2 = 2.;
      
      vec4 hcell = hash42(cellOrig + .5 + float(color_id) * 0.1);
      
      // alternate cell configuration
      if (hcell.x < .5) {
          o1 = cellOrig+vec2(1,0); 
          o2 = cellOrig+vec2(0,1);
          o1p1 = right;
          o1p2 = top;
          o2p1 = left;
          o2p2 = bottom;
          angleOffset1 = 1.;
          angleOffset2 = -1.;
      }


      // calculate position along circle
      vec2 rel1 = cellPos * rot(screen_angle) - o1; // uv relative to circle 1
      vec2 rel2 = cellPos * rot(screen_angle) - o2;
      float c1p = angleOffset1 + atan(rel1.x, rel1.y)/6.28*4.;
      float c2p = angleOffset2 + atan(rel2.x, rel2.y)/6.28*4.;

      float valeur = 0.;
      valeur = (1. - texture(image,  uv_coord)).r / 2.;
      valeur = map(valeur, 0., 1., 0.02, 1.02);

      // CALCUL DES SIGNED DISTANCES
      float sd1 = length(rel1) - .5 + valeur;
      sd1 = min(sd1, -(length(rel1) -.5 -valeur));
      
      float sd2 = length(rel2) - .5 + valeur;
      sd2 = min(sd2, -(length(rel2) - .5 - valeur));
       
      // CUMUL COULEURS
      float gris = 0.;    
      gris += mix(1., 1., smootherstep01(c1p)) * smoothstep(0.,.05, sd1);
      gris += mix(1., 1., smootherstep01(c2p)) * smoothstep(0.,.05, sd2);


      gris = step(0.5, gris);

      fragColor = 1. - gris;
    

    } else {
      fragColor = -1.;
    }


}
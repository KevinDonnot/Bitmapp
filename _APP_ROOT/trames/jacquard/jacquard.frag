#version 300 es
precision mediump float;

uniform sampler2D image;
uniform sampler2D jacquard;
uniform float ruling;


uniform int color_count, color_id;
uniform int orientation;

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
///////////////////////
/* {{ HELPER FUNCTIONS }} */



#define magic_number 3.

void main() {


    float motifs_actifs = 15.;
    float steps = motifs_actifs;
    float gris = -1.0;
    vec2 uv_coord = process_uv(uv);


    if (uv_coord.x > 0.0) {

        ////////////////////////////////////////////
        ////////////////////////////////////////////
        ////////////////////////////////////////////
        ////////////////////////////////////////////
        /// TRAME

        vec2 lod = format/inch_to_mm*ruling*magic_number;

        vec2 uv_pixel = floor(uv_coord*lod)/lod;
        

	    gris = texture(image, uv_pixel).r;

        float steps_bw = steps+2.;
        gris = floor(gris*steps_bw)/steps_bw;


        // TOURNER L'IMPLANTATION DE LA TRAME
        if (orientation == 1) {
            uv_coord *= rot(1.5707963268);
            lod *= rot(1.5707963268);
        }
        

         // INIT IMAGE INTERPRETATION
        float w_motif = 16.;
        float grille_motif = 4.;

        float trame = 1.0;

        if (gris < 1. / steps_bw-0.01) {
            // PURE BLACK
            trame = 0.0;
        } else if (gris >= 1. - (1. / steps_bw)) {

            // PURE WHITE
            trame = 1.0;
        } else {

            gris -= 1. / steps_bw;

         
            // DÉTERMINER LE MOTIF À UTILISER
            float n_motif = floor(gris*steps_bw);
            float motif = n_motif;

            // LE TROUVER DANS L'ATLAS
            float motif_x = mod(motif, grille_motif);
            float motif_y = floor(motif / grille_motif);
        
            // RÉCUPÉRER LES POSITIONS DES PIXELS DANS L'ATLAS
            float y = floor((uv_coord.y*lod.y*w_motif) / w_motif);
            y = mod(y, w_motif);
            y += (grille_motif-motif_y-1.)*w_motif;// AJOUTER LE BON MOTIF
            
    
            float x = mod(uv_coord.x*lod.x, w_motif) ;  // RÉCUPÉRER LE PIXEL DANS LE MOTIF
            x += motif_x*w_motif;                        // AJOUTER LE BON MOTIF                
    
            // POSITION
            vec2 p = vec2(x, y);
            p /= grille_motif*w_motif;


            if (y > 6.) {
                trame = 1.0;
            }
    
    
            trame = texture(jacquard, p).r;

            
        }
        
        gris = trame;


        
       
        
        
        }
    
    fragColor = gris;
}
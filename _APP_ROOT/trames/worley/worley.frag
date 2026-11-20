#version 300 es
precision mediump float;

uniform sampler2D image;
uniform float ruling;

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

in vec2 uv;
out float fragColor;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

#define magic_number 2.


/////////////////////////////////////////////////
// WORLEY / Cellular noise 2D
// Recherche sur les 9 cellules voisines : renvoie F1 et F2.
// Les positions des points caractéristiques sont produites uniquement
// à partir de hash12. La structure du motif reste déterministe.
vec2 cellular(vec2 P) {
    vec2 cell = floor(P);
    vec2 localP = fract(P);

    float f1 = 1.0e6;
    float f2 = 1.0e6;

    for (int y = -1; y <= 1; ++y) {
        for (int x = -1; x <= 1; ++x) {
            vec2 offset = vec2(float(x), float(y));
            vec2 neighbor = cell + offset;

            // Deux appels au même hash génèrent les coordonnées X et Y.
            float randomX = 0.9*hash12(neighbor);
            float randomY = 0.9*hash12(neighbor - hash12(neighbor));
            vec2 featurePoint = offset + vec2(randomX, randomY);

            vec2 delta = localP - featurePoint;
            float distanceSquared = dot(delta, delta);

            if (distanceSquared < f1) {
                f2 = f1;
                f1 = distanceSquared;
            } else if (distanceSquared < f2) {
                f2 = distanceSquared;
            }
        }
    }

    return sqrt(vec2(f1, f2));
}

////////////////////////

void main() {
    float gris = -1.0;
    vec2 uv_coord = process_uv(uv);

    if (uv_coord.x > 0.0) {
        vec2 noise_coord = uv_coord * format / inch_to_mm * ruling * magic_number;
        noise_coord += color_id * 100.0;

        float valeur = texture(image, uv_coord).r;
        float trame = 1.025;
        trame -= cellular(noise_coord).x;

        // ADJUST CONTRASTS
        if (trame > 0.5) {
            trame = gain(trame, 1.3);
        }else {
            trame = gain(trame, 4.);
        }

        gris = step(trame, valeur);


        if (valeur >= 0.995) {
            gris = 1.0;
        } else if (valeur <= 0.005) {
            gris = 0.0;
        }

        
        
        //gris = trame;
    }

    fragColor = gris;
}

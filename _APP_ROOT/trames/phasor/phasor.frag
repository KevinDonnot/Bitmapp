#version 300 es
precision mediump float;


in vec2 uv;
out float fragColor;

uniform sampler2D image;
uniform sampler2D mask;
uniform vec2 resolution;
uniform float ruling, orientation, double_mode;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;

///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform int color_id;
uniform int color_count;


///////////////////////
/* {{ HELPER FUNCTIONS }} */


//https://www.shadertoy.com/view/NsdGz2


////////////////////////////////////////////////////////////////////////////
# define PI 3.141592
# define TWO_PI 6.283185
# define MAXUINT 0xffffffffu

# define FREQUENCY 20.

# define CELL_SIZE 0.0666667
# define N_IMPULSES 10

# define magic_number 0.002

////////////////////////


uvec2 pcg2d(uvec2 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * 1664525u;
    v.y += v.x * 1664525u;
    v = v ^ (v>>16u);
    v.x += v.y * 1664525u;
    v.y += v.x * 1664525u;
    v = v ^ (v>>16u);
    return v;
}

float gaussian_pdf_2d(const vec2 p, const float std_dev) {
    float std_dev_sqr = std_dev * std_dev;
    return 0.1591549 / std_dev_sqr * exp(-0.5 * dot(p, p) / std_dev_sqr);
}

float instantaneous_phase(const vec2 p, const float omega, const vec2 u, const float phase){
    return omega * dot(p, u) + phase;
}

vec2 phasor(vec2 p, float omega, vec2 u, float phase, float std_dev) {
    float instantaneous_phase_v = instantaneous_phase(p, omega, u, phase);
    return gaussian_pdf_2d(p, std_dev) * vec2(cos(instantaneous_phase_v), sin(instantaneous_phase_v));
}

vec2 phasors_in_cell(const ivec2 cell_index_2d, const vec2 p, const float f, float orientation_gris) {
    uvec2 hash_input = uvec2(cell_index_2d + 1);
	vec2 sum_of_phasors = vec2(0.0);
    const float std_dev = CELL_SIZE / 3.;
	for(int i = 0; i < N_IMPULSES; ++i) {
        vec2 impulse_position = vec2(pcg2d(hash_input)) / float(MAXUINT);
		vec2 distance_p_impulse = (p - impulse_position) * CELL_SIZE;
		sum_of_phasors += phasor(distance_p_impulse, f * TWO_PI, vec2(cos(orientation_gris), sin(orientation_gris)), 0., std_dev);
        hash_input.x += 227u;
        hash_input.y += 13u;
	}
	return sum_of_phasors;
}

vec2 phasor_noise(vec2 uv, float f, float orientation_gris) { 
	vec2 uv_grid = uv / CELL_SIZE;
	ivec2 cell_index_2d = ivec2(uv_grid);
	vec2  distance_grid = uv_grid - vec2(cell_index_2d);
	vec2 noise = vec2(0.);
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            noise += phasors_in_cell(cell_index_2d + ivec2(i, j), distance_grid - vec2(i, j), f, orientation_gris);
        }
    }
    return noise;
}


void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = screen_angle + 1.57079632679;

	if (uv_coord.x > 0.0) {
		
		float valeur = texture(image, uv_coord).r;

		////////////////////////////////////
		vec2 noise_coord = uv_coord*format*ruling*magic_number;
		noise_coord += float(color_id)*100.0;

		float orientation_gris = orientation * (valeur * 3.6) + screen_angle;
		vec2 phasor_noise_v = phasor_noise(noise_coord, FREQUENCY, orientation_gris);
    	float phase = atan(phasor_noise_v.y, phasor_noise_v.x);

    	float gris_phasor = sin(phase);
    	

    	//gris_phasor = sqrt(gris_phasor);
    	if (double_mode > 0.5) {
    		gris_phasor *= sin(phase);
    		gris_phasor *= 2.;
    		gris_phasor -= 1.;
    	}
    	
    	gris_phasor *= 0.5;
		gris_phasor += 0.5;
		gris_phasor = gain(gris_phasor, 0.4);
			
    	////////////////////////////

    	gris = step(gris_phasor, valeur);
    	//gris = gris_phasor;

	}


  fragColor = gris;
}
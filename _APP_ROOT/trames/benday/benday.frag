#version 300 es
precision mediump float;


uniform sampler2D image;
uniform float ruling, randomness_position;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;

in vec2 uv;
out float fragColor;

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


const float PI = 3.1415926535897932384626433832795;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

//https://www.shadertoy.com/view/fXK3W1

//==============================================================================
// see https://www.shadertoy.com/view/dtySDy.
vec3 hexround(vec3 h) {
    // We hope compiler doesn't actually compute z.
    h=floor((floor(h-h.yzx)-floor(h.zxy-h))/3.0+0.5);
    return vec3(h.xy,-h.x-h.y);
}

vec3 hexrnd(vec4 seed) {
    vec2 v=3.0*hash44(seed).xy;
    vec3 r=vec3(v,-v.x-v.y);
    return r-hexround(r);
}

vec2 hexcell(vec3 h,vec3 period,vec4 seed,float jitter,out vec3 p1,out vec3 p2) {
    vec4 d1=vec4(0,0,0,7),d2=vec4(0,0,0,7);
    vec3 H=hexround(h);
    // We hope compiler does something sensible
    // with this loop.
    for(int x=-2;x<=+2;++x)
        for(int y=-2;y<=+2;++y)
            if(-2<=x+y&&x+y<=+2)
            {
                vec3 C=H+vec3(x,y,-x-y);
                vec3 c=C+jitter*hexrnd(vec4(floor(mod(C+0.5,period)),0)+seed);
                vec4 d=vec4(c-h,dot(c-h,c-h));
                d=(d.w<d2.w?d:d2);
                d2=(d.w<d1.w?d1:d);
                d1=(d1.w<d.w?d1:d);
            }
    p1=d1.xyz;
    p2=d2.xyz;
    return vec2(d1.w,d2.w);
}

vec3 xy2cube(vec2 r) {
    return vec3(+2,-1,-1)/3.0*r.x+vec3(0,+1,-1)/sqrt(3.0)*r.y;
}



void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);
	
	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = -screen_angle;
	
	if (uv_coord.x > 0.0) {
		
		gris = texture(image, uv_coord).r;

		//////////////////////////////////////////
		vec2 benday_coord = (uv_coord-.5) * ruling * format/inch_to_mm;
		benday_coord *= 2.;
		benday_coord *= rot(screen_angle);

	    vec3 p1,p2;
	    vec2 d = hexcell(xy2cube(benday_coord), vec3(0.), vec4(0.), randomness_position ,p1 ,p2);
	    float trame = smoothstep(0.69,-0.04,d.x);

	    gris = step(trame, gris);
		// gris = trame;
	}


	fragColor = gris;
	//fragColor = 1.;
}







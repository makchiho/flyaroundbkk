"""Who there is. Faces are mixtures of the model's own shapes; nobody here is or resembles a real person."""
U = 'expression/units/asian/'
CALM = {U + 'eyebrows-left-inner-up': .22, U + 'eyebrows-right-inner-up': .22, U + 'mouth-corner-puller': .3}
M = {'macrodetails/asian-male-young': 1, 'macrodetails/universal-male-young-averagemuscle-averageweight': 1}
F = {'macrodetails/asian-female-young': 1, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1}
both = lambda n, w: {'both:' + n: w}
FACES = {
    'man': M | CALM | both('eyes/*-eye-scale-incr', .25) | {'head/head-oval': .4, 'mouth/mouth-scale-vert-decr': .2, 'nose/nose-width2-incr': .15},
    'woman': F | CALM | both('eyes/*-eye-scale-incr', .2) | {'head/head-oval': .45, 'head/head-round': .15},
}
PEOPLE = {
    'man': dict(sex='m', age=28, face='man', brows='eyebrow012', lashes='eyelashes01', tone=[.50, .315, .205], hair='short', lip=.35),
    'woman': dict(sex='f', age=26, face='woman', brows='eyebrow008', lashes='eyelashes01', tone=[.56, .365, .25], hair='long', lip=.6),
}

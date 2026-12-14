// Piezas del arte. Sin las obligatorias se usa el dibujo por código.
const ART_REQUIRED = [
  'pierna_izq', 'pierna_der', 'cadera', 'cuello', 'torso',
  'brazo_izq', 'antebrazo_izq', 'mano_izq', 'mano_izq_abierta', 'hombro_izq',
  'brazo_der', 'antebrazo_der', 'mano_der', 'mano_der_abierta', 'hombro_der',
  'cabeza', 'pantalla', 'antena', 'antena_luz',
  'ojos', 'ojos_cerrados', 'ojos_felices', 'ojos_corazon', 'ojos_mareados', 'ojos_sorpresa',
  'boca', 'boca_grande', 'boca_o', 'boca_hablar', 'boca_lengua', 'boca_dormido', 'boca_ondulada',
];
const ART_OPTIONAL = [
  'gorro_navidad', 'sombrero_bruja', 'antifaz', 'gafas_sol',
  'perfil_cabeza', 'perfil_torso', 'perfil_brazo', 'perfil_antebrazo', 'perfil_mano', 'perfil_pierna', 'perfil_antena', 'perfil_antena_luz', 'perfil_pantalla',
  'perfil_ojos', 'perfil_ojos_cerrados', 'perfil_ojos_felices', 'perfil_boca', 'perfil_boca_o', 'perfil_boca_hablar',
  'perfil_gorro_navidad', 'perfil_sombrero_bruja', 'perfil_antifaz', 'perfil_gafas_sol',
  'gorro_fiesta', 'casco_obra', 'sombrero_paja', 'perfil_gorro_fiesta', 'perfil_casco_obra', 'perfil_sombrero_paja',
];

module.exports = { ART_REQUIRED, ART_OPTIONAL };

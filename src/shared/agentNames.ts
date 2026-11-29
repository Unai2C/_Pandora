// Display names of the agents (model ids stay as they are: they name files and saved data).
export const AGENT_NAMES: Record<string, string> = {
  Aegis_Core: 'Bastel', Aegis_Drone: 'Vekra', Aethercore_Sentinel: 'Elyron', Aqua_Sigil_Wisp: 'Ondrel', Arcane_Data_Core: 'Cifrón', Aureate_Sentinel: 'Aurex',
  Celestial_Orbweaver: 'Véspera', Celestial_Prism_Orb: 'Iridia', Celestial_Resonance_B: 'Sónar', Ember_Golem_Orb: 'Brasek', Mosslit_Sentinel: 'Musgrel',
  Orbital_Cipher: 'Keplin', Pulse_Sentinel: 'Pulso', Rose_Quartz_Arcana: 'Roshal', Smiling_Skybot: 'Chispa', Triad_Sentinel: 'Triskel', Void_Sentinel: 'Umbrek',
  Sentinel_Core: 'Pandora'
}
export function agentName(id: string) { return AGENT_NAMES[id] ?? id.replace(/_/g, ' ') }

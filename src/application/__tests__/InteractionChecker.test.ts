import { checkInteractions, checkVaultInteractions, findDrugMentions, formatReport } from '../InteractionChecker';
import type { Allergy, Medication } from '../../domain/types';

const med = (name: string): Medication => ({
  id: name, name, dose: null, frequency: null, duration: null, route: null, active: true,
  source: 'user', confirmed: true, documentId: null, createdAt: '2026-01-01T00:00:00Z',
});
const allergy = (substance: string): Allergy => ({
  id: substance, substance, reaction: null, severity: null, source: 'user', confirmed: true, documentId: null,
  createdAt: '2026-01-01T00:00:00Z',
});

describe('findDrugMentions', () => {
  it('recognises generic names, brands and accents', () => {
    const names = findDrugMentions('¿Puedo tomar Advil con mi Losartán y una cerveza?').map(m => m.entry.name);
    expect(names).toEqual(expect.arrayContaining(['Ibuprofeno', 'Losartán', 'Alcohol']));
  });
  it('returns nothing for unrelated text', () => {
    expect(findDrugMentions('hola, cómo estás')).toEqual([]);
  });
});

describe('checkInteractions', () => {
  it('flags NSAID + ARB from the vault', () => {
    const r = checkInteractions('puedo tomar ibuprofeno?', [med('Losartán 50 mg')], []);
    const ids = r.warnings.map(w => w.id);
    expect(ids.some(id => id.startsWith('nsaid_arb'))).toBe(true);
    expect(r.warnings.find(w => w.kind === 'precaution' && w.id === 'nsaid_general')).toBeTruthy();
  });

  it('flags a dangerous pair mentioned in the same question even with an empty vault', () => {
    const r = checkInteractions('tomo sildenafil y me dieron isosorbide', [], []);
    expect(r.warnings.some(w => w.id.startsWith('nitrate_pde5') && w.severity === 'alta')).toBe(true);
  });

  it('cross-checks registered allergies', () => {
    const r = checkInteractions('me recetaron amoxicilina', [], [allergy('Penicilina')]);
    expect(r.warnings.some(w => w.kind === 'allergy')).toBe(true);
  });

  it('never claims safety when nothing is documented', () => {
    const r = checkInteractions('puedo tomar paracetamol?', [med('Losartán')], []);
    expect(r.warnings.filter(w => w.kind === 'interaction')).toHaveLength(0);
    const text = formatReport(r);
    expect(text).toMatch(/no significa que la combinación sea segura/i);
    expect(text).toMatch(/médico o farmacéutico/i);
  });

  it('reports unknown drug-like words honestly', () => {
    const r = checkInteractions('puedo tomar zumbratina?', [], []);
    expect(r.mentioned).toHaveLength(0);
    expect(formatReport(r)).toMatch(/No reconocí/);
  });

  it('does not treat the same drug twice as an interaction', () => {
    const r = checkInteractions('puedo tomar ibuprofeno', [med('Ibuprofeno')], []);
    expect(r.warnings.some(w => w.id.startsWith('nsaid_nsaid'))).toBe(false);
  });
});

describe('English names', () => {
  it('recognises English generic names and brands', () => {
    const names = findDrugMentions('can I take ibuprofen or Tylenol with my blood pressure pill? maybe a beer').map(m => m.entry.name);
    expect(names).toEqual(expect.arrayContaining(['Ibuprofeno', 'Paracetamol', 'Alcohol']));
    const r = checkInteractions('can i take ibuprofen for a headache?', [med('Losartan')], []);
    expect(r.warnings.some(w => w.id.startsWith('nsaid_arb'))).toBe(true);
  });
});

describe('checkVaultInteractions', () => {
  it('finds pairs inside the vault', () => {
    const w = checkVaultInteractions([med('Warfarina'), med('Aspirina 100 mg')], []);
    expect(w.some(x => x.id.startsWith('aspirin_anticoagulant') || x.id.startsWith('nsaid_anticoagulant'))).toBe(true);
  });
});

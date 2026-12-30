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

describe('gaps found before the public release', () => {
  const ids = (q: string, meds: string[], allergies: string[] = []) =>
    checkInteractions(q, meds.map(med), allergies.map(allergy)).warnings.map(w => w.id);

  it.each(['Penicillin', 'penicilina', 'Amoxicillin', 'Ampicilina'])('allergy written as "%s" warns about amoxicillin', a => {
    expect(ids('me recetaron amoxicilina', [], [a]).some(id => id.startsWith('penicillin:'))).toBe(true);
  });
  it('warns about the exact medicine the person is allergic to, listed or not', () => {
    expect(ids('puedo tomar losartán?', [], ['Losartán']).some(id => id.startsWith('direct_allergy'))).toBe(true);
    const r = checkInteractions('me dieron gabapentina', [], [allergy('Gabapentina')]);
    expect(r.warnings.some(w => w.kind === 'allergy')).toBe(true);
    expect(formatReport(r)).not.toMatch(/No reconocí/);
  });
  it('does not turn unrelated allergies into warnings', () => {
    expect(ids('puedo tomar losartán?', [], ['Polen', 'Penicilina']).some(id => /allergy|penicillin/.test(id))).toBe(false);
  });
  it('checks every component of a combined medicine', () => {
    expect(ids('puedo tomar sertralina?', ['Paracetamol + Tramadol']).some(id => id.startsWith('ssri_tramadol'))).toBe(true);
    const w = checkVaultInteractions([med('Paracetamol/Tramadol'), med('Fluoxetina')], []);
    expect(w.some(x => x.id.startsWith('ssri_tramadol'))).toBe(true);
  });
  it('warns about taking the same medicine twice under two names', () => {
    expect(ids('puedo tomar Tylenol?', ['Paracetamol 500 mg']).some(id => id.startsWith('same_group'))).toBe(true);
    expect(checkVaultInteractions([med('Xarelto'), med('Eliquis')], []).some(w => w.id.startsWith('same_group'))).toBe(true);
  });
  it('shows the name the person used', () => {
    const w = checkVaultInteractions([med('Eliquis'), med('Ibuprofeno')], []);
    expect(w[0].drugs).toEqual(expect.arrayContaining(['Eliquis', 'Ibuprofeno']));
  });
  it('does not read a salt as a supplement', () => {
    expect(ids('puedo tomar losartan potassium?', []).some(id => id.startsWith('arb_potassium'))).toBe(false);
    expect(checkVaultInteractions([med('Losartán potásico 50 mg')], [])).toEqual([]);
    expect(ids('puedo tomar potasio?', ['Losartán potásico']).some(id => id.startsWith('arb_potassium'))).toBe(true);
  });
  it('says which recorded medicines it could not compare', () => {
    const r = checkInteractions('puedo tomar ibuprofeno?', [med('Gabapentina')], []);
    expect(formatReport(r)).toMatch(/No pude comparar.*Gabapentina/);
  });
});

// Curated, offline reference of well-documented drug interactions and precautions.
// Scope: common medicines people take at home. It is deliberately conservative: it only lists
// warnings that appear in official product labels (FDA / EMA / AEMPS) and WHO guidance.
// It never states that a combination is safe. Absence of a rule means "unknown", not "safe".

export type DrugClass =
  | 'nsaid' | 'paracetamol' | 'aspirin' | 'anticoagulant' | 'antiplatelet' | 'ace_inhibitor' | 'arb'
  | 'diuretic' | 'potassium_sparing' | 'potassium' | 'statin' | 'macrolide' | 'azole_antifungal'
  | 'ssri' | 'snri' | 'tramadol' | 'opioid' | 'benzodiazepine' | 'maoi' | 'triptan' | 'lithium'
  | 'metformin' | 'sulfonylurea' | 'insulin' | 'levothyroxine' | 'calcium_iron_antacid' | 'tetracycline'
  | 'fluoroquinolone' | 'nitrate' | 'pde5' | 'digoxin' | 'amiodarone' | 'verapamil_diltiazem'
  | 'methotrexate' | 'trimethoprim' | 'metronidazole' | 'alcohol' | 'grapefruit' | 'clopidogrel'
  | 'ppi_omeprazole' | 'penicillin' | 'cephalosporin' | 'sulfonamide' | 'corticosteroid'
  | 'antihistamine_sedating' | 'warfarin' | 'doac' | 'beta_blocker' | 'qt_prolonging' | 'ondansetron'
  | 'dextromethorphan' | 'pseudoephedrine' | 'combined_contraceptive' | 'rifampicin' | 'carbamazepine';

export type DrugEntry = {
  /** Canonical name shown to the user (Spanish). */
  name: string;
  /** Lowercase, accent-free synonyms and common brand names (Latin America and Spain). */
  synonyms: string[];
  classes: DrugClass[];
};

/** Normalizes user text the same way IntentRouter does. */
export const normalizeDrugText = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const DRUGS: DrugEntry[] = [
  { name: 'Ibuprofeno', synonyms: ['ibuprofeno', 'advil', 'motrin', 'brufen', 'ibupirac', 'actron', 'ibuprofen', 'nurofen'], classes: ['nsaid'] },
  { name: 'Naproxeno', synonyms: ['naproxeno', 'aleve', 'flanax', 'naprosyn', 'naproxen', 'naproxen sodium'], classes: ['nsaid'] },
  { name: 'Diclofenaco', synonyms: ['diclofenaco', 'voltaren', 'cataflam', 'diclofenac', 'diclofenac sodium'], classes: ['nsaid'] },
  { name: 'Ketorolaco', synonyms: ['ketorolaco', 'ketorolac', 'dolac', 'toradol', 'ketorolac tromethamine'], classes: ['nsaid'] },
  { name: 'Meloxicam', synonyms: ['meloxicam', 'mobic'], classes: ['nsaid'] },
  { name: 'Celecoxib', synonyms: ['celecoxib', 'celebrex'], classes: ['nsaid'] },
  { name: 'Paracetamol', synonyms: ['paracetamol', 'acetaminofen', 'acetaminophen', 'tylenol', 'panadol', 'tempra', 'tafirol'], classes: ['paracetamol'] },
  { name: 'Aspirina', synonyms: ['aspirina', 'aspirin', 'acido acetilsalicilico', 'asa', 'cardioaspirina', 'ecotrin', 'acetylsalicylic acid', 'baby aspirin', 'excedrin'], classes: ['aspirin', 'antiplatelet', 'nsaid'] },
  { name: 'Warfarina', synonyms: ['warfarina', 'warfarin', 'coumadin', 'acenocumarol', 'sintrom', 'warfarin sodium', 'acenocoumarol', 'blood thinner'], classes: ['anticoagulant', 'warfarin'] },
  { name: 'Rivaroxabán', synonyms: ['rivaroxaban', 'xarelto', 'apixaban', 'eliquis', 'dabigatran', 'pradaxa', 'edoxaban'], classes: ['anticoagulant', 'doac'] },
  { name: 'Clopidogrel', synonyms: ['clopidogrel', 'plavix', 'iscover'], classes: ['antiplatelet', 'clopidogrel'] },
  { name: 'Enalapril', synonyms: ['enalapril', 'renitec', 'lisinopril', 'captopril', 'ramipril', 'perindopril', 'benazepril', 'zestril', 'prinivil'], classes: ['ace_inhibitor'] },
  { name: 'Losartán', synonyms: ['losartan', 'cozaar', 'valsartan', 'diovan', 'telmisartan', 'micardis', 'candesartan', 'irbesartan', 'olmesartan', 'losartan potassium', 'avapro', 'benicar', 'atacand'], classes: ['arb'] },
  { name: 'Hidroclorotiazida', synonyms: ['hidroclorotiazida', 'hctz', 'clortalidona', 'indapamida', 'hydrochlorothiazide', 'chlorthalidone', 'indapamide', 'water pill', 'water pills'], classes: ['diuretic'] },
  { name: 'Furosemida', synonyms: ['furosemida', 'lasix', 'furosemide'], classes: ['diuretic'] },
  { name: 'Espironolactona', synonyms: ['espironolactona', 'aldactone', 'eplerenona', 'amilorida', 'spironolactone', 'eplerenone', 'amiloride'], classes: ['diuretic', 'potassium_sparing'] },
  { name: 'Suplemento de potasio', synonyms: ['potasio', 'cloruro de potasio', 'kcl', 'potassium', 'potassium chloride', 'potassium supplement'], classes: ['potassium'] },
  { name: 'Atorvastatina', synonyms: ['atorvastatina', 'lipitor', 'rosuvastatina', 'crestor', 'pravastatina', 'atorvastatin', 'rosuvastatin', 'pravastatin'], classes: ['statin'] },
  { name: 'Simvastatina', synonyms: ['simvastatina', 'zocor', 'lovastatina', 'simvastatin', 'lovastatin'], classes: ['statin'] },
  { name: 'Claritromicina', synonyms: ['claritromicina', 'klaricid', 'eritromicina', 'clarithromycin', 'erythromycin', 'biaxin'], classes: ['macrolide', 'qt_prolonging'] },
  { name: 'Azitromicina', synonyms: ['azitromicina', 'zitromax', 'azithromycin', 'z-pak', 'zpack', 'zithromax'], classes: ['macrolide', 'qt_prolonging'] },
  { name: 'Ketoconazol', synonyms: ['ketoconazol', 'itraconazol', 'fluconazol', 'voriconazol', 'diflucan', 'ketoconazole', 'itraconazole', 'fluconazole', 'voriconazole'], classes: ['azole_antifungal', 'qt_prolonging'] },
  { name: 'Sertralina', synonyms: ['sertralina', 'zoloft', 'fluoxetina', 'prozac', 'paroxetina', 'escitalopram', 'lexapro', 'citalopram', 'fluvoxamina', 'sertraline', 'fluoxetine', 'paroxetine', 'fluvoxamine', 'paxil', 'celexa'], classes: ['ssri'] },
  { name: 'Venlafaxina', synonyms: ['venlafaxina', 'efexor', 'duloxetina', 'cymbalta', 'desvenlafaxina', 'venlafaxine', 'duloxetine', 'desvenlafaxine', 'effexor', 'pristiq'], classes: ['snri'] },
  { name: 'Tramadol', synonyms: ['tramadol', 'tramal', 'tramacet', 'ultram'], classes: ['tramadol', 'opioid'] },
  { name: 'Codeína', synonyms: ['codeina', 'morfina', 'oxicodona', 'oxycontin', 'fentanilo', 'hidrocodona', 'tapentadol', 'codeine', 'morphine', 'oxycodone', 'fentanyl', 'hydrocodone', 'vicodin', 'percocet', 'opioid', 'painkiller'], classes: ['opioid'] },
  { name: 'Clonazepam', synonyms: ['clonazepam', 'rivotril', 'alprazolam', 'xanax', 'diazepam', 'valium', 'lorazepam', 'ativan', 'zolpidem', 'klonopin', 'ambien', 'benzo', 'benzodiazepine'], classes: ['benzodiazepine'] },
  { name: 'Sumatriptán', synonyms: ['sumatriptan', 'imigran', 'rizatriptan', 'zolmitriptan', 'imitrex', 'maxalt'], classes: ['triptan'] },
  { name: 'Litio', synonyms: ['litio', 'carbonato de litio', 'lithium', 'lithium carbonate'], classes: ['lithium'] },
  { name: 'Metformina', synonyms: ['metformina', 'glucophage', 'metformin', 'metformin hydrochloride'], classes: ['metformin'] },
  { name: 'Glibenclamida', synonyms: ['glibenclamida', 'gliburida', 'glimepirida', 'gliclazida', 'glyburide', 'glibenclamide', 'glimepiride', 'gliclazide', 'amaryl'], classes: ['sulfonylurea'] },
  { name: 'Insulina', synonyms: ['insulina', 'insulin', 'lantus', 'novorapid', 'insulin glargine', 'humalog', 'novolog'], classes: ['insulin'] },
  { name: 'Levotiroxina', synonyms: ['levotiroxina', 'eutirox', 'synthroid', 'levothyroxine', 'levoxyl', 'thyroid pill'], classes: ['levothyroxine'] },
  { name: 'Calcio / hierro / antiácidos', synonyms: ['calcio', 'carbonato de calcio', 'hierro', 'sulfato ferroso', 'antiacido', 'antiacidos', 'hidroxido de aluminio', 'magnesio', 'melox', 'gaviscon', 'calcium', 'calcium carbonate', 'iron', 'ferrous sulfate', 'antacid', 'antacids', 'tums', 'maalox', 'mylanta', 'aluminum hydroxide', 'magnesium'], classes: ['calcium_iron_antacid'] },
  { name: 'Doxiciclina', synonyms: ['doxiciclina', 'tetraciclina', 'minociclina', 'doxycycline', 'tetracycline', 'minocycline'], classes: ['tetracycline'] },
  { name: 'Ciprofloxacino', synonyms: ['ciprofloxacino', 'ciprofloxacina', 'cipro', 'levofloxacino', 'levofloxacina', 'moxifloxacino', 'norfloxacino', 'ciprofloxacin', 'levofloxacin', 'moxifloxacin', 'norfloxacin', 'levaquin'], classes: ['fluoroquinolone', 'qt_prolonging'] },
  { name: 'Nitroglicerina', synonyms: ['nitroglicerina', 'isosorbide', 'dinitrato de isosorbide', 'mononitrato', 'nitroglycerin', 'isosorbide mononitrate', 'isosorbide dinitrate', 'nitrate', 'nitrates'], classes: ['nitrate'] },
  { name: 'Sildenafilo', synonyms: ['sildenafil', 'sildenafilo', 'viagra', 'tadalafilo', 'tadalafil', 'cialis', 'vardenafilo', 'revatio', 'levitra'], classes: ['pde5'] },
  { name: 'Digoxina', synonyms: ['digoxina', 'lanoxin', 'digoxin'], classes: ['digoxin'] },
  { name: 'Amiodarona', synonyms: ['amiodarona', 'cordarone', 'amiodarone', 'pacerone'], classes: ['amiodarone', 'qt_prolonging'] },
  { name: 'Verapamilo', synonyms: ['verapamilo', 'verapamil', 'diltiazem', 'cardizem', 'calan'], classes: ['verapamil_diltiazem'] },
  { name: 'Metotrexato', synonyms: ['metotrexato', 'methotrexate', 'metotrexate', 'trexall'], classes: ['methotrexate'] },
  { name: 'Trimetoprim-sulfametoxazol', synonyms: ['trimetoprim', 'sulfametoxazol', 'cotrimoxazol', 'bactrim', 'septra', 'tmp-smx', 'trimethoprim', 'sulfamethoxazole', 'co-trimoxazole', 'sulfa drug'], classes: ['trimethoprim', 'sulfonamide'] },
  { name: 'Metronidazol', synonyms: ['metronidazol', 'flagyl', 'tinidazol', 'metronidazole', 'tinidazole'], classes: ['metronidazole'] },
  { name: 'Alcohol', synonyms: ['alcohol', 'cerveza', 'vino', 'licor', 'trago', 'tragos', 'tomar alcohol', 'beber', 'beer', 'wine', 'liquor', 'drink', 'drinking', 'drinks', 'booze', 'a few drinks'], classes: ['alcohol'] },
  { name: 'Toronja / pomelo', synonyms: ['toronja', 'pomelo', 'jugo de toronja', 'zumo de pomelo', 'grapefruit', 'grapefruit juice'], classes: ['grapefruit'] },
  { name: 'Omeprazol', synonyms: ['omeprazol', 'esomeprazol', 'nexium', 'losec', 'omeprazole', 'esomeprazole', 'prilosec'], classes: ['ppi_omeprazole'] },
  { name: 'Amoxicilina', synonyms: ['amoxicilina', 'amoxil', 'penicilina', 'ampicilina', 'amoxicilina clavulanico', 'augmentin', 'clavulin', 'amoxicillin', 'penicillin', 'ampicillin', 'amoxicillin clavulanate'], classes: ['penicillin'] },
  { name: 'Cefalexina', synonyms: ['cefalexina', 'cefuroxima', 'ceftriaxona', 'cefadroxilo', 'cefixima', 'cephalexin', 'cefuroxime', 'ceftriaxone', 'cefadroxil', 'cefixime', 'keflex'], classes: ['cephalosporin'] },
  { name: 'Prednisona', synonyms: ['prednisona', 'prednisolona', 'dexametasona', 'metilprednisolona', 'betametasona', 'prednisone', 'prednisolone', 'dexamethasone', 'methylprednisolone', 'betamethasone', 'steroid', 'steroids'], classes: ['corticosteroid'] },
  { name: 'Clorfenamina', synonyms: ['clorfenamina', 'clorfeniramina', 'difenhidramina', 'benadryl', 'hidroxizina', 'chlorpheniramine', 'diphenhydramine', 'hydroxyzine', 'antihistamine'], classes: ['antihistamine_sedating'] },
  { name: 'Propranolol', synonyms: ['propranolol', 'atenolol', 'metoprolol', 'bisoprolol', 'carvedilol', 'beta blocker', 'beta-blocker', 'lopressor', 'tenormin'], classes: ['beta_blocker'] },
  { name: 'Ondansetrón', synonyms: ['ondansetron', 'zofran'], classes: ['ondansetron', 'qt_prolonging'] },
  { name: 'Dextrometorfano', synonyms: ['dextrometorfano', 'dextromethorphan', 'jarabe para la tos', 'cough syrup', 'robitussin', 'delsym', 'nyquil', 'dayquil'], classes: ['dextromethorphan'] },
  { name: 'Pseudoefedrina', synonyms: ['pseudoefedrina', 'fenilefrina', 'descongestionante', 'pseudoephedrine', 'phenylephrine', 'sudafed', 'decongestant'], classes: ['pseudoephedrine'] },
  { name: 'Anticonceptivo combinado', synonyms: ['anticonceptivo', 'anticonceptivos', 'pastilla anticonceptiva', 'pildora', 'yasmin', 'diane', 'birth control', 'birth control pill', 'the pill', 'contraceptive', 'contraceptives', 'oral contraceptive'], classes: ['combined_contraceptive'] },
  { name: 'Rifampicina', synonyms: ['rifampicina', 'rifampin', 'rifampicin'], classes: ['rifampicin'] },
  { name: 'Carbamazepina', synonyms: ['carbamazepina', 'tegretol', 'fenitoina', 'fenobarbital', 'carbamazepine', 'phenytoin', 'phenobarbital', 'dilantin'], classes: ['carbamazepine'] },
  { name: 'Fenelzina (IMAO)', synonyms: ['fenelzina', 'tranilcipromina', 'selegilina', 'moclobemida', 'imao', 'phenelzine', 'tranylcypromine', 'selegiline', 'moclobemide', 'maoi', 'nardil', 'parnate'], classes: ['maoi'] },
];

export type Severity = 'alta' | 'media' | 'baja';

export type InteractionRule = {
  id: string;
  a: DrugClass;
  b: DrugClass;
  severity: Severity;
  /** Plain-Spanish explanation of the documented risk. */
  risk: string;
  /** What the person can do: always "comenta con…", never a dose instruction. */
  advice: string;
  source: string;
};

const LABEL = 'Fichas técnicas (FDA / EMA / AEMPS)';
const WHO = 'OMS · Formulario Modelo / Lista de Medicamentos Esenciales';

export const INTERACTION_RULES: InteractionRule[] = [
  { id: 'nsaid_anticoagulant', a: 'nsaid', b: 'anticoagulant', severity: 'alta', risk: 'Los antiinflamatorios aumentan el riesgo de sangrado cuando se toman con anticoagulantes.', advice: 'No lo tomes sin consultar. Pregunta a tu médico o farmacéutico por una alternativa para el dolor (por ejemplo, paracetamol).', source: LABEL },
  { id: 'nsaid_antiplatelet', a: 'nsaid', b: 'antiplatelet', severity: 'media', risk: 'Combinar antiinflamatorios con antiagregantes (aspirina, clopidogrel) aumenta el riesgo de sangrado digestivo.', advice: 'Consulta antes de usarlos juntos de forma habitual.', source: LABEL },
  { id: 'nsaid_ssri', a: 'nsaid', b: 'ssri', severity: 'media', risk: 'Los antidepresivos ISRS junto con antiinflamatorios aumentan el riesgo de sangrado, sobre todo digestivo.', advice: 'Si necesitas analgésico con frecuencia, coméntalo con tu médico.', source: LABEL },
  { id: 'nsaid_ace', a: 'nsaid', b: 'ace_inhibitor', severity: 'media', risk: 'Los antiinflamatorios pueden reducir el efecto de los medicamentos para la presión y afectar al riñón, especialmente si también tomas diurético.', advice: 'Evita el uso prolongado sin supervisión. Pregunta por alternativas.', source: LABEL },
  { id: 'nsaid_arb', a: 'nsaid', b: 'arb', severity: 'media', risk: 'Los antiinflamatorios pueden reducir el efecto de los medicamentos para la presión (losartán y similares) y afectar al riñón, especialmente con diurético.', advice: 'Evita el uso prolongado sin supervisión. Pregunta por alternativas.', source: LABEL },
  { id: 'nsaid_diuretic', a: 'nsaid', b: 'diuretic', severity: 'media', risk: 'Antiinflamatorios con diuréticos aumentan el riesgo de daño renal y reducen el efecto del diurético.', advice: 'Consulta antes de combinarlos más de uno o dos días.', source: LABEL },
  { id: 'nsaid_lithium', a: 'nsaid', b: 'lithium', severity: 'alta', risk: 'Los antiinflamatorios pueden subir los niveles de litio en sangre hasta niveles tóxicos.', advice: 'No los combines sin que tu médico lo sepa.', source: LABEL },
  { id: 'nsaid_methotrexate', a: 'nsaid', b: 'methotrexate', severity: 'alta', risk: 'Los antiinflamatorios pueden aumentar la toxicidad del metotrexato.', advice: 'Consulta siempre antes de tomar un antiinflamatorio.', source: LABEL },
  { id: 'nsaid_corticosteroid', a: 'nsaid', b: 'corticosteroid', severity: 'media', risk: 'Corticoides con antiinflamatorios aumentan el riesgo de úlcera y sangrado de estómago.', advice: 'Coméntalo con tu médico; puede indicarte protección gástrica o una alternativa.', source: LABEL },
  { id: 'nsaid_nsaid', a: 'nsaid', b: 'nsaid', severity: 'media', risk: 'Tomar dos antiinflamatorios a la vez no alivia más y duplica el riesgo de daño en estómago y riñón.', advice: 'Usa solo uno, y consulta si el dolor no cede.', source: WHO },
  { id: 'aspirin_anticoagulant', a: 'aspirin', b: 'anticoagulant', severity: 'alta', risk: 'Aspirina con anticoagulantes aumenta mucho el riesgo de sangrado.', advice: 'Solo bajo indicación médica expresa.', source: LABEL },
  { id: 'ace_potassium', a: 'ace_inhibitor', b: 'potassium', severity: 'alta', risk: 'Los inhibidores de la ECA (enalapril y similares) suben el potasio; con suplementos de potasio puede llegar a niveles peligrosos para el corazón.', advice: 'No tomes suplementos de potasio sin control de laboratorio.', source: LABEL },
  { id: 'arb_potassium', a: 'arb', b: 'potassium', severity: 'alta', risk: 'Losartán y similares suben el potasio; con suplementos de potasio puede llegar a niveles peligrosos para el corazón.', advice: 'No tomes suplementos de potasio sin control de laboratorio.', source: LABEL },
  { id: 'ace_potassium_sparing', a: 'ace_inhibitor', b: 'potassium_sparing', severity: 'media', risk: 'Enalapril y similares con espironolactona pueden subir demasiado el potasio.', advice: 'Es una combinación frecuente, pero requiere análisis periódicos. Confirma que tu médico lo controla.', source: LABEL },
  { id: 'arb_potassium_sparing', a: 'arb', b: 'potassium_sparing', severity: 'media', risk: 'Losartán y similares con espironolactona pueden subir demasiado el potasio.', advice: 'Es una combinación frecuente, pero requiere análisis periódicos. Confirma que tu médico lo controla.', source: LABEL },
  { id: 'ace_arb', a: 'ace_inhibitor', b: 'arb', severity: 'media', risk: 'Tomar enalapril (o similar) junto con losartán (o similar) no suele recomendarse: más riesgo de potasio alto, presión baja y daño renal.', advice: 'Verifica con tu médico si realmente te indicaron los dos.', source: LABEL },
  { id: 'ace_lithium', a: 'ace_inhibitor', b: 'lithium', severity: 'alta', risk: 'Los medicamentos para la presión tipo enalapril pueden subir los niveles de litio.', advice: 'Requiere control de niveles de litio.', source: LABEL },
  { id: 'diuretic_lithium', a: 'diuretic', b: 'lithium', severity: 'alta', risk: 'Los diuréticos pueden subir los niveles de litio hasta la toxicidad.', advice: 'Requiere control de niveles de litio.', source: LABEL },
  { id: 'statin_macrolide', a: 'statin', b: 'macrolide', severity: 'alta', risk: 'Claritromicina o eritromicina con estatinas (sobre todo simvastatina y atorvastatina) aumentan el riesgo de daño muscular grave.', advice: 'Avisa al médico que tomas estatina antes de empezar el antibiótico.', source: LABEL },
  { id: 'statin_azole', a: 'statin', b: 'azole_antifungal', severity: 'alta', risk: 'Antifúngicos como itraconazol o ketoconazol con estatinas aumentan el riesgo de daño muscular grave.', advice: 'Avisa al médico que tomas estatina.', source: LABEL },
  { id: 'statin_grapefruit', a: 'statin', b: 'grapefruit', severity: 'baja', risk: 'La toronja (pomelo) puede aumentar los niveles de simvastatina y atorvastatina.', advice: 'Evita grandes cantidades de jugo de toronja.', source: LABEL },
  { id: 'ssri_tramadol', a: 'ssri', b: 'tramadol', severity: 'alta', risk: 'Tramadol con antidepresivos ISRS puede causar síndrome serotoninérgico (agitación, fiebre, temblor, latidos rápidos).', advice: 'Si tienes esos síntomas busca atención. Pide al médico otra opción para el dolor.', source: LABEL },
  { id: 'snri_tramadol', a: 'snri', b: 'tramadol', severity: 'alta', risk: 'Tramadol con venlafaxina o duloxetina puede causar síndrome serotoninérgico.', advice: 'Pide al médico otra opción para el dolor.', source: LABEL },
  { id: 'ssri_triptan', a: 'ssri', b: 'triptan', severity: 'media', risk: 'Triptanes para migraña con antidepresivos ISRS pueden causar síndrome serotoninérgico.', advice: 'Coméntalo con tu médico; muchas personas los usan juntos con vigilancia.', source: LABEL },
  { id: 'ssri_maoi', a: 'ssri', b: 'maoi', severity: 'alta', risk: 'Combinar un ISRS con un IMAO es peligroso (síndrome serotoninérgico grave).', advice: 'Nunca sin indicación expresa; suele requerir semanas de separación.', source: LABEL },
  { id: 'dextromethorphan_ssri', a: 'dextromethorphan', b: 'ssri', severity: 'media', risk: 'El dextrometorfano (jarabes para la tos) con antidepresivos ISRS puede causar síndrome serotoninérgico.', advice: 'Pregunta al farmacéutico por un jarabe sin dextrometorfano.', source: LABEL },
  { id: 'opioid_benzo', a: 'opioid', b: 'benzodiazepine', severity: 'alta', risk: 'Opioides con benzodiacepinas (clonazepam, alprazolam…) pueden deprimir la respiración y causar somnolencia extrema.', advice: 'Solo bajo supervisión médica estricta. Nunca con alcohol.', source: LABEL },
  { id: 'opioid_alcohol', a: 'opioid', b: 'alcohol', severity: 'alta', risk: 'Alcohol con opioides (tramadol, codeína…) aumenta el riesgo de depresión respiratoria.', advice: 'Evita el alcohol mientras tomes estos medicamentos.', source: LABEL },
  { id: 'benzo_alcohol', a: 'benzodiazepine', b: 'alcohol', severity: 'alta', risk: 'Alcohol con benzodiacepinas o hipnóticos potencia la sedación y puede ser peligroso.', advice: 'Evita el alcohol mientras los tomes.', source: LABEL },
  { id: 'antihistamine_alcohol', a: 'antihistamine_sedating', b: 'alcohol', severity: 'media', risk: 'Antihistamínicos que dan sueño (clorfenamina, difenhidramina) con alcohol aumentan la somnolencia.', advice: 'No conduzcas ni manejes máquinas.', source: LABEL },
  { id: 'benzo_antihistamine', a: 'benzodiazepine', b: 'antihistamine_sedating', severity: 'media', risk: 'Dos medicamentos sedantes juntos aumentan la somnolencia y el riesgo de caídas.', advice: 'Coméntalo con tu médico.', source: LABEL },
  { id: 'metronidazole_alcohol', a: 'metronidazole', b: 'alcohol', severity: 'media', risk: 'Metronidazol con alcohol puede causar náuseas, vómitos, enrojecimiento y palpitaciones.', advice: 'Evita el alcohol durante el tratamiento y hasta 2-3 días después.', source: LABEL },
  { id: 'paracetamol_alcohol', a: 'paracetamol', b: 'alcohol', severity: 'media', risk: 'El consumo habitual de alcohol aumenta el riesgo de daño al hígado por paracetamol.', advice: 'Si bebes con frecuencia, no superes la dosis indicada y coméntalo con tu médico.', source: LABEL },
  { id: 'metformin_alcohol', a: 'metformin', b: 'alcohol', severity: 'media', risk: 'Alcohol en exceso con metformina aumenta el riesgo de acidosis láctica y de bajadas de azúcar.', advice: 'Evita el consumo excesivo.', source: LABEL },
  { id: 'warfarin_macrolide', a: 'warfarin', b: 'macrolide', severity: 'alta', risk: 'Antibióticos como claritromicina o azitromicina pueden aumentar el efecto de la warfarina y el riesgo de sangrado.', advice: 'Avisa al médico que tomas anticoagulante; puede necesitar un control de INR.', source: LABEL },
  { id: 'warfarin_azole', a: 'warfarin', b: 'azole_antifungal', severity: 'alta', risk: 'Fluconazol y otros antifúngicos aumentan el efecto de la warfarina.', advice: 'Avisa al médico; requiere control de INR.', source: LABEL },
  { id: 'warfarin_trimethoprim', a: 'warfarin', b: 'trimethoprim', severity: 'alta', risk: 'Trimetoprim-sulfametoxazol aumenta el efecto de la warfarina.', advice: 'Avisa al médico; requiere control de INR.', source: LABEL },
  { id: 'warfarin_metronidazole', a: 'warfarin', b: 'metronidazole', severity: 'alta', risk: 'Metronidazol aumenta el efecto de la warfarina.', advice: 'Avisa al médico; requiere control de INR.', source: LABEL },
  { id: 'warfarin_amiodarone', a: 'warfarin', b: 'amiodarone', severity: 'alta', risk: 'Amiodarona aumenta el efecto de la warfarina.', advice: 'Requiere ajuste y control de INR.', source: LABEL },
  { id: 'warfarin_paracetamol', a: 'warfarin', b: 'paracetamol', severity: 'baja', risk: 'Paracetamol en dosis altas y continuas puede aumentar el efecto de la warfarina.', advice: 'Uso ocasional es la opción habitual para el dolor; si lo usas a diario, coméntalo.', source: LABEL },
  { id: 'doac_azole', a: 'doac', b: 'azole_antifungal', severity: 'alta', risk: 'Ketoconazol o itraconazol aumentan los niveles de anticoagulantes como rivaroxabán o apixabán.', advice: 'Avisa al médico antes de empezar el antifúngico.', source: LABEL },
  { id: 'nitrate_pde5', a: 'nitrate', b: 'pde5', severity: 'alta', risk: 'Sildenafilo, tadalafilo o similares con nitratos (nitroglicerina, isosorbide) pueden causar una caída peligrosa de la presión.', advice: 'Nunca los combines. Si tienes dolor de pecho y tomaste uno de estos, dilo en urgencias.', source: LABEL },
  { id: 'digoxin_amiodarone', a: 'digoxin', b: 'amiodarone', severity: 'alta', risk: 'Amiodarona sube los niveles de digoxina.', advice: 'Requiere ajuste de dosis por el médico y control de niveles.', source: LABEL },
  { id: 'digoxin_verapamil', a: 'digoxin', b: 'verapamil_diltiazem', severity: 'alta', risk: 'Verapamilo o diltiazem suben los niveles de digoxina y pueden bajar demasiado el pulso.', advice: 'Requiere control médico.', source: LABEL },
  { id: 'digoxin_macrolide', a: 'digoxin', b: 'macrolide', severity: 'media', risk: 'Claritromicina puede subir los niveles de digoxina.', advice: 'Avisa al médico que tomas digoxina.', source: LABEL },
  { id: 'beta_verapamil', a: 'beta_blocker', b: 'verapamil_diltiazem', severity: 'alta', risk: 'Betabloqueantes con verapamilo o diltiazem pueden bajar demasiado el pulso y la presión.', advice: 'Solo bajo indicación y control médico.', source: LABEL },
  { id: 'methotrexate_trimethoprim', a: 'methotrexate', b: 'trimethoprim', severity: 'alta', risk: 'Trimetoprim-sulfametoxazol con metotrexato aumenta la toxicidad en la sangre.', advice: 'Avisa siempre que tomas metotrexato antes de recibir un antibiótico.', source: LABEL },
  { id: 'levothyroxine_calcium', a: 'levothyroxine', b: 'calcium_iron_antacid', severity: 'baja', risk: 'Calcio, hierro y antiácidos reducen la absorción de la levotiroxina.', advice: 'Sepáralos al menos 4 horas; toma la levotiroxina en ayunas.', source: LABEL },
  { id: 'tetracycline_calcium', a: 'tetracycline', b: 'calcium_iron_antacid', severity: 'baja', risk: 'Calcio, hierro, lácteos y antiácidos reducen la absorción de doxiciclina y tetraciclinas.', advice: 'Sepáralos 2-3 horas.', source: LABEL },
  { id: 'fluoroquinolone_calcium', a: 'fluoroquinolone', b: 'calcium_iron_antacid', severity: 'baja', risk: 'Calcio, hierro y antiácidos reducen la absorción de ciprofloxacino y similares.', advice: 'Toma el antibiótico 2 horas antes o 6 horas después.', source: LABEL },
  { id: 'fluoroquinolone_corticosteroid', a: 'fluoroquinolone', b: 'corticosteroid', severity: 'media', risk: 'Ciprofloxacino y similares con corticoides aumentan el riesgo de rotura de tendón, sobre todo en mayores de 60.', advice: 'Si notas dolor en un tendón, suspende la actividad y consulta.', source: LABEL },
  { id: 'qt_qt', a: 'qt_prolonging', b: 'qt_prolonging', severity: 'media', risk: 'Dos medicamentos que alargan el intervalo QT juntos aumentan el riesgo de arritmias.', advice: 'Avisa al médico de todo lo que tomas, incluidos antibióticos y antieméticos.', source: LABEL },
  { id: 'clopidogrel_omeprazole', a: 'clopidogrel', b: 'ppi_omeprazole', severity: 'media', risk: 'Omeprazol y esomeprazol pueden reducir el efecto protector del clopidogrel.', advice: 'Pregunta si conviene otro protector gástrico (por ejemplo, pantoprazol).', source: LABEL },
  { id: 'sulfonylurea_alcohol', a: 'sulfonylurea', b: 'alcohol', severity: 'media', risk: 'Alcohol con glibenclamida o similares aumenta el riesgo de bajadas de azúcar.', advice: 'Evita el alcohol en ayunas.', source: LABEL },
  { id: 'insulin_beta', a: 'insulin', b: 'beta_blocker', severity: 'baja', risk: 'Los betabloqueantes pueden ocultar los síntomas de una bajada de azúcar (temblor, palpitaciones).', advice: 'Vigila el azúcar con más frecuencia.', source: LABEL },
  { id: 'pseudoephedrine_maoi', a: 'pseudoephedrine', b: 'maoi', severity: 'alta', risk: 'Descongestionantes con IMAO pueden causar crisis de presión arterial.', advice: 'Nunca sin consultar.', source: LABEL },
  { id: 'rifampicin_contraceptive', a: 'rifampicin', b: 'combined_contraceptive', severity: 'alta', risk: 'La rifampicina reduce el efecto de los anticonceptivos hormonales.', advice: 'Usa un método adicional durante el tratamiento y un tiempo después; consúltalo.', source: LABEL },
  { id: 'carbamazepine_contraceptive', a: 'carbamazepine', b: 'combined_contraceptive', severity: 'alta', risk: 'Carbamazepina, fenitoína y fenobarbital reducen el efecto de los anticonceptivos hormonales.', advice: 'Consulta por un método alternativo.', source: LABEL },
  { id: 'potassium_sparing_potassium', a: 'potassium_sparing', b: 'potassium', severity: 'alta', risk: 'Espironolactona con suplementos de potasio puede causar potasio peligrosamente alto.', advice: 'No tomes suplementos de potasio sin control de laboratorio.', source: LABEL },
];

/** Allergy cross-reactivity: if the user has a registered allergy whose text matches `allergyPattern`, warn about these classes. */
export type AllergyRule = { id: string; allergyPattern: RegExp; classes: DrugClass[]; risk: string; advice: string; source: string };

export const ALLERGY_RULES: AllergyRule[] = [
  { id: 'penicillin', allergyPattern: /penicill?in|amoxicill?in|ampicill?in|beta-?lacta/, classes: ['penicillin'], risk: 'Tienes registrada alergia a penicilina: este medicamento pertenece a la misma familia.', advice: 'No lo tomes sin que el médico conozca tu alergia.', source: LABEL },
  { id: 'penicillin_cephalosporin', allergyPattern: /penicill?in|amoxicill?in|ampicill?in/, classes: ['cephalosporin'], risk: 'Tienes registrada alergia a penicilina: algunas cefalosporinas pueden dar reacción cruzada (poco frecuente, pero documentada).', advice: 'Avisa al médico de tu alergia antes de tomarlo.', source: LABEL },
  { id: 'nsaid_aspirin', allergyPattern: /aspirin|acetilsalic|acetylsalic|\baines?\b|\bnsaids?\b|ibuprofen|naproxen|diclofenac|ketorolac|anti-?inflam/, classes: ['nsaid', 'aspirin'], risk: 'Tienes registrada alergia o intolerancia a aspirina/antiinflamatorios: otros antiinflamatorios pueden provocar la misma reacción.', advice: 'Pregunta por paracetamol u otra alternativa.', source: LABEL },
  { id: 'sulfonamide', allergyPattern: /\bsulfas?\b|sulfonamid|sulfamethox|sulfametox|cotrimoxazol|bactrim|septra/, classes: ['sulfonamide'], risk: 'Tienes registrada alergia a sulfas: este medicamento contiene una sulfonamida.', advice: 'No lo tomes sin que el médico conozca tu alergia.', source: LABEL },
];

/** Precautions for common over-the-counter medicines (WHO / product labels). Shown when the drug is mentioned. */
export type PrecautionRule = { id: string; classes: DrugClass[]; text: string; source: string };

export const PRECAUTION_RULES: PrecautionRule[] = [
  { id: 'paracetamol_max', classes: ['paracetamol'], text: 'Paracetamol: la dosis máxima habitual para adultos indicada en las fichas técnicas es de 4 g al día (muchas guías recomiendan no pasar de 3 g). Revisa que otros productos (antigripales) no lo contengan también.', source: LABEL },
  { id: 'nsaid_general', classes: ['nsaid'], text: 'Antiinflamatorios (ibuprofeno, naproxeno, diclofenaco…): tómalos con comida, la menor dosis y el menor tiempo posible. Evítalos si tienes úlcera, insuficiencia renal, insuficiencia cardíaca o estás en el tercer trimestre de embarazo.', source: WHO },
  { id: 'aspirin_children', classes: ['aspirin'], text: 'Aspirina: no se recomienda en menores de 16 años con fiebre o infecciones virales (riesgo de síndrome de Reye).', source: LABEL },
  { id: 'antibiotic_course', classes: ['penicillin', 'cephalosporin', 'macrolide', 'fluoroquinolone', 'tetracycline', 'trimethoprim'], text: 'Antibióticos: solo con indicación médica y completando los días indicados; no guardes sobrantes para otra ocasión.', source: WHO },
  { id: 'fluoroquinolone_general', classes: ['fluoroquinolone'], text: 'Ciprofloxacino y similares: si aparece dolor en tendones, hormigueo o alteraciones del ánimo, suspende la actividad física y consulta.', source: LABEL },
  { id: 'opioid_driving', classes: ['opioid', 'benzodiazepine', 'antihistamine_sedating'], text: 'Este medicamento puede dar sueño o lentitud de reflejos: no conduzcas ni manejes máquinas hasta saber cómo te afecta.', source: LABEL },
  { id: 'metformin_contrast', classes: ['metformin'], text: 'Metformina: avisa si te van a hacer un estudio con contraste o una cirugía; a veces se suspende temporalmente por indicación médica.', source: LABEL },
  { id: 'levothyroxine_fasting', classes: ['levothyroxine'], text: 'Levotiroxina: tómala en ayunas, 30-60 minutos antes del desayuno, siempre a la misma hora.', source: LABEL },
  { id: 'anticoagulant_bleeding', classes: ['anticoagulant'], text: 'Anticoagulantes: ante sangrado que no para, heces negras, orina con sangre o un golpe fuerte en la cabeza, busca atención de inmediato. Avisa a cualquier médico o dentista que lo tomas.', source: LABEL },
  { id: 'corticosteroid_stop', classes: ['corticosteroid'], text: 'Corticoides por varios días: no los suspendas de golpe; el médico indica cómo reducirlos.', source: LABEL },
];

/**
 * Clinical Template Seed Data for Indian OPD
 *
 * Contains default clinical templates for chief complaints, examination
 * checklists, and investigation panels used in Indian outpatient departments.
 * Each template includes structured JSON content matching the typed interfaces
 * in `templates.types.ts` for SOAP auto-fill, exam findings, and test panels.
 *
 * Template types:
 * - **complaint**: Chief complaint templates with SOAP auto-fill and common diagnoses
 * - **examination**: System-wise examination templates with checkbox-style findings
 * - **investigation_panel**: Categorized test panels for one-tap ordering
 *
 * @module clinical-templates-data
 */

import type {
  ComplaintTemplateContent,
  ExamTemplateContent,
  InvestigationPanelContent,
} from "../services/opd/shared/templates.types";

// =============================================================================
// SEED ENTRY TYPE
// =============================================================================

/** Shape of a single clinical template entry for seeding */
export interface ClinicalTemplateSeedEntry {
  /** Template type: complaint, examination, investigation_panel, rx_template */
  templateType: string;
  /** Display name (e.g., "Fever") */
  name: string;
  /** Unique code within type (kebab-case, e.g., "complaint-fever") */
  code: string;
  /** Grouping category (e.g., "general", "chronic", "cardiovascular") */
  category: string;
  /** Structured JSON content matching the typed interface */
  content:
    | ComplaintTemplateContent
    | ExamTemplateContent
    | InvestigationPanelContent;
  /** Display sort order (0-based, grouped by category) */
  sortOrder: number;
}

// =============================================================================
// COMPLAINT TEMPLATES (templateType: "complaint")
// =============================================================================

const COMPLAINT_TEMPLATES: ClinicalTemplateSeedEntry[] = [
  {
    templateType: "complaint",
    name: "Fever",
    code: "complaint-fever",
    category: "general",
    sortOrder: 0,
    content: {
      subjective:
        "Duration of fever, pattern (continuous/intermittent/remittent), " +
        "associated symptoms (chills, rigors, sweating, body ache, headache, " +
        "sore throat, cough, rash, joint pain), recent travel, sick contacts, " +
        "medication taken so far.",
      objective:
        "Temperature recording, throat examination, lymph node palpation, " +
        "chest auscultation, abdominal examination for hepatosplenomegaly, " +
        "skin rash assessment, hydration status.",
      assessment:
        "Differential: Viral fever, URTI, Dengue, Malaria, Typhoid, UTI. " +
        "Consider seasonal patterns and local endemic diseases.",
      plan:
        "Antipyretics (Paracetamol 500mg SOS), adequate oral fluids, rest. " +
        "Investigations if fever >3 days: CBC, Dengue NS1/IgM, Widal, " +
        "Malaria smear, Urine routine. Review in 3 days or earlier if worsening.",
      commonDiagnoses: [
        { code: "R50.9", name: "Fever, unspecified" },
        {
          code: "J06.9",
          name: "Acute upper respiratory infection, unspecified",
        },
        { code: "A90", name: "Dengue fever" },
        { code: "A01.0", name: "Typhoid fever" },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Cough",
    code: "complaint-cough",
    category: "general",
    sortOrder: 1,
    content: {
      subjective:
        "Duration of cough, type (dry/productive), sputum character " +
        "(color, amount, blood-tinged), associated symptoms (fever, " +
        "breathlessness, chest pain, wheeze, weight loss, night sweats), " +
        "smoking history, occupational exposure, TB contact history.",
      objective:
        "Chest auscultation (breath sounds, added sounds), respiratory rate, " +
        "SpO2, throat examination, lymph node palpation, chest percussion.",
      assessment:
        "Differential: URTI, Acute bronchitis, Pneumonia, Pulmonary TB, " +
        "Asthma exacerbation, COPD exacerbation, Allergic cough.",
      plan:
        "Cough suppressant/expectorant as appropriate, steam inhalation. " +
        "If productive >2 weeks: Chest X-ray, sputum AFB. " +
        "If fever with cough: CBC, CRP, Chest X-ray. " +
        "Antibiotics if bacterial infection suspected. Review in 5-7 days.",
      commonDiagnoses: [
        { code: "R05", name: "Cough" },
        { code: "J20.9", name: "Acute bronchitis, unspecified" },
        { code: "J18.9", name: "Pneumonia, unspecified" },
        { code: "A15.0", name: "Tuberculosis of lung" },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Headache",
    code: "complaint-headache",
    category: "general",
    sortOrder: 2,
    content: {
      subjective:
        "Location (frontal, temporal, occipital, diffuse), onset (sudden/gradual), " +
        "severity (1-10), character (throbbing, pressing, stabbing), duration, " +
        "triggers (stress, food, sleep, light, noise), associated symptoms " +
        "(nausea, vomiting, visual disturbance, neck stiffness, fever), " +
        "medication history, previous episodes.",
      objective:
        "Blood pressure measurement, neurological examination (pupils, " +
        "cranial nerves, motor power, reflexes), fundoscopy if indicated, " +
        "neck stiffness assessment, sinus tenderness palpation.",
      assessment:
        "Differential: Tension headache, Migraine, Sinusitis, " +
        "Hypertensive headache, Cluster headache. Red flags: sudden severe " +
        "onset, fever with neck stiffness, focal neurological deficit.",
      plan:
        "Analgesics (Paracetamol/Ibuprofen), stress management, adequate sleep. " +
        "If migraine: Sumatriptan SOS, prophylaxis if frequent. " +
        "If sinusitis: Decongestant, steam inhalation. " +
        "Red flags: urgent CT Head, neurology referral.",
      commonDiagnoses: [
        { code: "R51", name: "Headache" },
        { code: "G43.9", name: "Migraine, unspecified" },
        { code: "J01.9", name: "Acute sinusitis, unspecified" },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Abdominal Pain",
    code: "complaint-abdominal-pain",
    category: "general",
    sortOrder: 3,
    content: {
      subjective:
        "Location (epigastric, periumbilical, RIF, LIF, diffuse), onset, " +
        "character (colicky, burning, dull, sharp), radiation, aggravating " +
        "and relieving factors, associated symptoms (nausea, vomiting, " +
        "diarrhea, constipation, bloating, blood in stool, fever, " +
        "urinary symptoms), dietary history, medication use (NSAIDs).",
      objective:
        "Abdominal inspection, palpation (tenderness, guarding, rigidity, " +
        "organomegaly), percussion, auscultation (bowel sounds), " +
        "rebound tenderness, McBurney point, Murphy sign if indicated.",
      assessment:
        "Differential: Gastritis/APD, Appendicitis, IBS, Renal colic, " +
        "Cholecystitis, Peptic ulcer, Gastroenteritis. " +
        "Surgical emergency if peritonitis signs present.",
      plan:
        "Antacids/PPI if gastritis, antispasmodics for colic. " +
        "Investigations: CBC, LFT, Lipase, USG Abdomen if indicated. " +
        "Surgical referral if appendicitis/cholecystitis suspected. " +
        "Dietary advice: avoid spicy food, small frequent meals.",
      commonDiagnoses: [
        { code: "R10.4", name: "Other and unspecified abdominal pain" },
        { code: "K29.7", name: "Gastritis, unspecified" },
        { code: "K35.8", name: "Acute appendicitis, other and unspecified" },
        { code: "K58.9", name: "Irritable bowel syndrome without diarrhoea" },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Back Pain",
    code: "complaint-back-pain",
    category: "general",
    sortOrder: 4,
    content: {
      subjective:
        "Location (cervical, thoracic, lumbar, sacral), onset (acute/chronic), " +
        "radiation (to legs, buttocks), character (dull, sharp, shooting), " +
        "aggravating factors (bending, lifting, prolonged sitting), " +
        "relieving factors (rest, position), numbness/tingling, " +
        "bladder/bowel dysfunction, occupation, previous episodes.",
      objective:
        "Spine inspection (posture, deformity, tenderness), range of motion, " +
        "straight leg raise (SLR) test, neurological examination of lower " +
        "limbs (power, reflexes, sensation), gait assessment.",
      assessment:
        "Differential: Mechanical low back pain, Lumbar disc herniation, " +
        "Sciatica, Lumbar spondylosis, Muscle spasm. " +
        "Red flags: cauda equina (bladder dysfunction), progressive weakness.",
      plan:
        "NSAIDs (Diclofenac/Ibuprofen), muscle relaxant if spasm, " +
        "hot fomentation, physiotherapy referral. " +
        "If radiculopathy: MRI Lumbar Spine. " +
        "Lifestyle: posture correction, core strengthening exercises. " +
        "Review in 1-2 weeks.",
      commonDiagnoses: [
        { code: "M54.5", name: "Low back pain" },
        {
          code: "M51.1",
          name: "Lumbar and other intervertebral disc disorders with radiculopathy",
        },
        { code: "M54.3", name: "Sciatica" },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Chest Pain",
    code: "complaint-chest-pain",
    category: "general",
    sortOrder: 5,
    content: {
      subjective:
        "Character (crushing, burning, stabbing, pleuritic), location, " +
        "radiation (to arm, jaw, back), onset (sudden/gradual), duration, " +
        "relation to exertion/rest/breathing/food, associated symptoms " +
        "(breathlessness, sweating, palpitations, nausea, cough), " +
        "risk factors (smoking, diabetes, hypertension, family history), " +
        "previous cardiac history.",
      objective:
        "Vital signs (BP both arms, HR, SpO2), cardiac auscultation " +
        "(heart sounds, murmurs), chest auscultation, JVP assessment, " +
        "peripheral pulses, pedal edema, ECG (12-lead).",
      assessment:
        "Differential: Angina/ACS, GERD, Musculoskeletal chest pain, " +
        "Pleurisy, Costochondritis, Anxiety. " +
        "URGENT: Rule out ACS if cardiac risk factors present.",
      plan:
        "URGENT if cardiac suspected: ECG, Troponin I, admit/refer cardiology. " +
        "If GERD: PPI, antacid, dietary modification. " +
        "If musculoskeletal: NSAIDs, reassurance. " +
        "Investigations: ECG, Chest X-ray, Troponin, 2D Echo if indicated.",
      commonDiagnoses: [
        { code: "R07.9", name: "Chest pain, unspecified" },
        { code: "I20.9", name: "Angina pectoris, unspecified" },
        {
          code: "K21.0",
          name: "Gastro-oesophageal reflux disease with oesophagitis",
        },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Diabetes Follow-up",
    code: "complaint-diabetes-followup",
    category: "chronic",
    sortOrder: 6,
    content: {
      subjective:
        "Medication compliance, home blood glucose readings, symptoms " +
        "(polyuria, polydipsia, polyphagia, weight change, blurred vision, " +
        "numbness/tingling in feet, wound healing), dietary adherence, " +
        "exercise routine, hypoglycemic episodes, last eye/foot exam.",
      objective:
        "Blood pressure, weight, BMI, foot examination (pulses, sensation, " +
        "ulcers, calluses, nail changes), fundoscopy or last ophthalmology " +
        "report, injection site inspection if on insulin.",
      assessment:
        "Diabetes control assessment: well-controlled (HbA1c <7%), " +
        "suboptimal (7-8%), poorly controlled (>8%). " +
        "Screen for complications: neuropathy, nephropathy, retinopathy.",
      plan:
        "Review and adjust medications based on HbA1c and home readings. " +
        "Labs: HbA1c (every 3 months), Fasting/PP glucose, KFT, " +
        "Urine microalbumin, Lipid profile (annually). " +
        "Ophthalmology referral for annual eye screening. " +
        "Dietary counseling, exercise advice. Follow-up in 1-3 months.",
      commonDiagnoses: [
        {
          code: "E11.9",
          name: "Type 2 diabetes mellitus without complications",
        },
        {
          code: "E11.65",
          name: "Type 2 diabetes mellitus with hyperglycaemia",
        },
      ],
    } satisfies ComplaintTemplateContent,
  },
  {
    templateType: "complaint",
    name: "Hypertension Follow-up",
    code: "complaint-hypertension-followup",
    category: "chronic",
    sortOrder: 7,
    content: {
      subjective:
        "Medication compliance, home BP readings, symptoms (headache, " +
        "dizziness, visual disturbance, chest pain, breathlessness, " +
        "palpitations, epistaxis), dietary salt intake, exercise routine, " +
        "stress levels, smoking/alcohol use, side effects of medications.",
      objective:
        "Blood pressure (both arms, sitting and standing), heart rate, " +
        "weight, BMI, cardiac auscultation, fundoscopy if indicated, " +
        "peripheral edema assessment, carotid bruit.",
      assessment:
        "BP control assessment: well-controlled (<140/90 or <130/80 if " +
        "diabetic), stage 1 (140-159/90-99), stage 2 (≥160/≥100). " +
        "Screen for target organ damage: LVH, renal impairment, retinopathy.",
      plan:
        "Review and adjust antihypertensives based on BP readings. " +
        "Labs: KFT, electrolytes, Lipid profile, ECG, 2D Echo if indicated. " +
        "Lifestyle: DASH diet, salt restriction (<5g/day), regular exercise, " +
        "weight management, stress reduction. Follow-up in 1 month.",
      commonDiagnoses: [
        { code: "I10", name: "Essential (primary) hypertension" },
        {
          code: "I11.9",
          name: "Hypertensive heart disease without heart failure",
        },
      ],
    } satisfies ComplaintTemplateContent,
  },
];

// =============================================================================
// EXAMINATION TEMPLATES (templateType: "examination")
// =============================================================================

const EXAMINATION_TEMPLATES: ClinicalTemplateSeedEntry[] = [
  {
    templateType: "examination",
    name: "Cardiovascular Examination",
    code: "exam-cardiovascular",
    category: "cardiovascular",
    sortOrder: 0,
    content: {
      system: "Cardiovascular",
      findings: [
        {
          name: "Heart Sounds",
          options: ["Normal S1 S2", "Murmur", "Gallop", "Muffled"],
        },
        { name: "JVP", options: ["Normal", "Raised"] },
        {
          name: "Peripheral Pulses",
          options: ["Normal", "Weak", "Absent", "Bounding"],
        },
        { name: "Edema", options: ["None", "Pedal", "Pitting", "Generalized"] },
      ],
    } satisfies ExamTemplateContent,
  },
  {
    templateType: "examination",
    name: "Respiratory Examination",
    code: "exam-respiratory",
    category: "respiratory",
    sortOrder: 1,
    content: {
      system: "Respiratory",
      findings: [
        {
          name: "Breath Sounds",
          options: ["Normal vesicular", "Bronchial", "Diminished", "Absent"],
        },
        {
          name: "Added Sounds",
          options: ["None", "Crackles", "Wheeze", "Rhonchi", "Pleural rub"],
        },
        { name: "Chest Movement", options: ["Symmetrical", "Asymmetrical"] },
        {
          name: "Percussion",
          options: ["Resonant", "Dull", "Hyper-resonant", "Stony dull"],
        },
      ],
    } satisfies ExamTemplateContent,
  },
  {
    templateType: "examination",
    name: "Abdominal Examination",
    code: "exam-abdominal",
    category: "gastrointestinal",
    sortOrder: 2,
    content: {
      system: "Abdominal",
      findings: [
        {
          name: "Inspection",
          options: ["Normal", "Distended", "Scars", "Visible peristalsis"],
        },
        {
          name: "Palpation",
          options: ["Soft", "Tender", "Guarding", "Rigidity", "Organomegaly"],
        },
        {
          name: "Percussion",
          options: ["Tympanic", "Dull", "Shifting dullness"],
        },
        {
          name: "Auscultation",
          options: ["Normal bowel sounds", "Hyperactive", "Absent", "Tinkling"],
        },
      ],
    } satisfies ExamTemplateContent,
  },
  {
    templateType: "examination",
    name: "Neurological Examination",
    code: "exam-neurological",
    category: "neurological",
    sortOrder: 3,
    content: {
      system: "Neurological",
      findings: [
        {
          name: "Consciousness",
          options: ["Alert", "Drowsy", "Confused", "Unconscious"],
        },
        {
          name: "Pupils",
          options: [
            "Equal reactive",
            "Unequal",
            "Fixed dilated",
            "Constricted",
          ],
        },
        {
          name: "Motor Power",
          options: ["5/5", "4/5", "3/5", "2/5", "1/5", "0/5"],
        },
        {
          name: "Reflexes",
          options: ["Normal", "Hyperactive", "Absent", "Clonus"],
        },
        {
          name: "Sensation",
          options: ["Intact", "Diminished", "Absent", "Hyperaesthesia"],
        },
      ],
    } satisfies ExamTemplateContent,
  },
  {
    templateType: "examination",
    name: "Musculoskeletal Examination",
    code: "exam-musculoskeletal",
    category: "musculoskeletal",
    sortOrder: 4,
    content: {
      system: "Musculoskeletal",
      findings: [
        {
          name: "Gait",
          options: ["Normal", "Antalgic", "Limping", "Waddling", "Ataxic"],
        },
        {
          name: "Range of Motion",
          options: ["Full", "Restricted", "Painful", "Crepitus"],
        },
        { name: "Swelling", options: ["None", "Mild", "Moderate", "Severe"] },
        { name: "Tenderness", options: ["None", "Mild", "Moderate", "Severe"] },
        { name: "Deformity", options: ["None", "Present"] },
      ],
    } satisfies ExamTemplateContent,
  },
];

// =============================================================================
// INVESTIGATION PANEL TEMPLATES (templateType: "investigation_panel")
// =============================================================================

const INVESTIGATION_PANEL_TEMPLATES: ClinicalTemplateSeedEntry[] = [
  {
    templateType: "investigation_panel",
    name: "Common Labs",
    code: "panel-common-labs",
    category: "laboratory",
    sortOrder: 0,
    content: {
      category: "Common Labs",
      tests: [
        { name: "CBC", code: "LAB-CBC", type: "lab" },
        { name: "ESR", code: "LAB-ESR", type: "lab" },
        { name: "CRP", code: "LAB-CRP", type: "lab" },
        { name: "Blood Sugar Fasting", code: "LAB-BSF", type: "lab" },
        { name: "Blood Sugar PP", code: "LAB-BSPP", type: "lab" },
        { name: "HbA1c", code: "LAB-HBA1C", type: "lab" },
        { name: "Lipid Profile", code: "LAB-LIPID", type: "lab" },
        { name: "Liver Function Test", code: "LAB-LFT", type: "lab" },
        { name: "Kidney Function Test", code: "LAB-KFT", type: "lab" },
        { name: "Thyroid Profile", code: "LAB-THYROID", type: "lab" },
        { name: "Urine Routine", code: "LAB-URINE", type: "lab" },
      ],
    } satisfies InvestigationPanelContent,
  },
  {
    templateType: "investigation_panel",
    name: "Imaging",
    code: "panel-imaging",
    category: "radiology",
    sortOrder: 1,
    content: {
      category: "Imaging",
      tests: [
        { name: "X-Ray Chest PA", code: "IMG-XRAY-CHEST", type: "imaging" },
        { name: "X-Ray Spine", code: "IMG-XRAY-SPINE", type: "imaging" },
        { name: "USG Abdomen", code: "IMG-USG-ABD", type: "imaging" },
        { name: "ECG", code: "IMG-ECG", type: "imaging" },
        { name: "2D Echo", code: "IMG-ECHO", type: "imaging" },
        { name: "CT Scan Head", code: "IMG-CT-HEAD", type: "imaging" },
        { name: "MRI Brain", code: "IMG-MRI-BRAIN", type: "imaging" },
      ],
    } satisfies InvestigationPanelContent,
  },
  {
    templateType: "investigation_panel",
    name: "Specialized",
    code: "panel-specialized",
    category: "specialized",
    sortOrder: 2,
    content: {
      category: "Specialized",
      tests: [
        { name: "Dengue NS1", code: "LAB-DENGUE-NS1", type: "lab" },
        { name: "Widal Test", code: "LAB-WIDAL", type: "lab" },
        { name: "Malaria Smear", code: "LAB-MALARIA", type: "lab" },
        { name: "Troponin I", code: "LAB-TROPONIN", type: "lab" },
        { name: "D-Dimer", code: "LAB-DDIMER", type: "lab" },
        { name: "Procalcitonin", code: "LAB-PCT", type: "lab" },
        { name: "Blood Culture", code: "LAB-BCULTURE", type: "lab" },
      ],
    } satisfies InvestigationPanelContent,
  },
];

// =============================================================================
// COMBINED EXPORT
// =============================================================================

/**
 * All clinical template seed entries combined
 *
 * Includes 8 complaint templates, 5 examination templates, and 3 investigation
 * panel templates — 16 system templates total for Indian OPD settings.
 */
export const CLINICAL_TEMPLATE_SEED_DATA: ClinicalTemplateSeedEntry[] = [
  ...COMPLAINT_TEMPLATES,
  ...EXAMINATION_TEMPLATES,
  ...INVESTIGATION_PANEL_TEMPLATES,
];

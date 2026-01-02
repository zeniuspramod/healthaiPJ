/**
 * Lab Test Seed Data
 * Comprehensive list of common diagnostic lab tests
 * Based on standard diagnostic center offerings in India
 */

const { PrismaClient } = require('../../packages/database/src/generated/diagnostic-client')

const LAB_TESTS = [
    // ==================== BIOCHEMISTRY ====================
    {
        code: 'CBC',
        name: 'Complete Blood Count',
        category: 'Hematology',
        subCategory: 'Routine',
        mrp: 350,
        b2bPrice: 250,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'EDTA (Purple top)',
        turnaroundTime: 6,
        methodology: 'Automated Cell Counter',
        normalRangeMale: 'WBC: 4-11 x10^9/L, RBC: 4.5-5.5 x10^12/L, Hb: 13-17 g/dL',
        normalRangeFemale: 'WBC: 4-11 x10^9/L, RBC: 4.0-5.0 x10^12/L, Hb: 12-15 g/dL',
        normalRangeChild: 'WBC: 5-15 x10^9/L, RBC: 3.8-5.5 x10^12/L, Hb: 11-16 g/dL',
        unit: 'Various',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'FBS',
        name: 'Fasting Blood Sugar',
        category: 'Biochemistry',
        subCategory: 'Diabetes',
        mrp: 150,
        b2bPrice: 100,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Fluoride (Grey top)',
        turnaroundTime: 4,
        methodology: 'Glucose Oxidase',
        normalRangeMale: '70-100 mg/dL',
        normalRangeFemale: '70-100 mg/dL',
        normalRangeChild: '60-100 mg/dL',
        unit: 'mg/dL',
        criticalValueMin: 40,
        criticalValueMax: 400,
        nablAccredited: true,
        requiresFasting: true,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'PPBS',
        name: 'Post Prandial Blood Sugar',
        category: 'Biochemistry',
        subCategory: 'Diabetes',
        mrp: 150,
        b2bPrice: 100,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Fluoride (Grey top)',
        turnaroundTime: 4,
        methodology: 'Glucose Oxidase',
        normalRangeMale: '< 140 mg/dL',
        normalRangeFemale: '< 140 mg/dL',
        normalRangeChild: '< 140 mg/dL',
        unit: 'mg/dL',
        criticalValueMin: null,
        criticalValueMax: 400,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'HBA1C',
        name: 'Glycosylated Hemoglobin (HbA1c)',
        category: 'Biochemistry',
        subCategory: 'Diabetes',
        mrp: 600,
        b2bPrice: 450,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'EDTA (Purple top)',
        turnaroundTime: 12,
        methodology: 'HPLC',
        normalRangeMale: '< 5.7%',
        normalRangeFemale: '< 5.7%',
        normalRangeChild: '< 5.7%',
        unit: '%',
        criticalValueMin: null,
        criticalValueMax: 15,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'LIPID',
        name: 'Lipid Profile',
        category: 'Biochemistry',
        subCategory: 'Cardiac',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '3ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'Enzymatic',
        normalRangeMale: 'Total Cholesterol: < 200 mg/dL, LDL: < 100 mg/dL, HDL: > 40 mg/dL, TG: < 150 mg/dL',
        normalRangeFemale: 'Total Cholesterol: < 200 mg/dL, LDL: < 100 mg/dL, HDL: > 50 mg/dL, TG: < 150 mg/dL',
        normalRangeChild: 'Total Cholesterol: < 170 mg/dL',
        unit: 'mg/dL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: true,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'LFT',
        name: 'Liver Function Test',
        category: 'Biochemistry',
        subCategory: 'Liver',
        mrp: 900,
        b2bPrice: 700,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '3ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'Enzymatic',
        normalRangeMale: 'SGOT: 5-40 U/L, SGPT: 7-56 U/L, ALP: 40-150 U/L, Bilirubin Total: 0.3-1.2 mg/dL',
        normalRangeFemale: 'SGOT: 5-35 U/L, SGPT: 7-45 U/L, ALP: 35-104 U/L, Bilirubin Total: 0.3-1.2 mg/dL',
        normalRangeChild: 'SGOT: 15-60 U/L, SGPT: 10-45 U/L',
        unit: 'Various',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'KFT',
        name: 'Kidney Function Test',
        category: 'Biochemistry',
        subCategory: 'Renal',
        mrp: 700,
        b2bPrice: 550,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '3ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'Enzymatic',
        normalRangeMale: 'Urea: 15-40 mg/dL, Creatinine: 0.7-1.3 mg/dL, Uric Acid: 3.5-7.2 mg/dL',
        normalRangeFemale: 'Urea: 15-40 mg/dL, Creatinine: 0.6-1.1 mg/dL, Uric Acid: 2.6-6.0 mg/dL',
        normalRangeChild: 'Urea: 10-40 mg/dL, Creatinine: 0.3-0.7 mg/dL',
        unit: 'mg/dL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'TSH',
        name: 'Thyroid Stimulating Hormone',
        category: 'Biochemistry',
        subCategory: 'Thyroid',
        mrp: 400,
        b2bPrice: 300,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'CLIA',
        normalRangeMale: '0.4-4.0 mIU/L',
        normalRangeFemale: '0.4-4.0 mIU/L',
        normalRangeChild: '0.7-6.4 mIU/L',
        unit: 'mIU/L',
        criticalValueMin: 0.1,
        criticalValueMax: 20,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'T3',
        name: 'Triiodothyronine (T3)',
        category: 'Biochemistry',
        subCategory: 'Thyroid',
        mrp: 350,
        b2bPrice: 250,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'CLIA',
        normalRangeMale: '80-200 ng/dL',
        normalRangeFemale: '80-200 ng/dL',
        normalRangeChild: '100-260 ng/dL',
        unit: 'ng/dL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'T4',
        name: 'Thyroxine (T4)',
        category: 'Biochemistry',
        subCategory: 'Thyroid',
        mrp: 350,
        b2bPrice: 250,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'CLIA',
        normalRangeMale: '4.5-12.0 µg/dL',
        normalRangeFemale: '4.5-12.0 µg/dL',
        normalRangeChild: '6.0-13.5 µg/dL',
        unit: 'µg/dL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== HEMATOLOGY ====================
    {
        code: 'ESR',
        name: 'Erythrocyte Sedimentation Rate',
        category: 'Hematology',
        subCategory: 'Routine',
        mrp: 150,
        b2bPrice: 100,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'EDTA (Purple top)',
        turnaroundTime: 2,
        methodology: 'Westergren Method',
        normalRangeMale: '0-15 mm/hr',
        normalRangeFemale: '0-20 mm/hr',
        normalRangeChild: '0-10 mm/hr',
        unit: 'mm/hr',
        criticalValueMin: null,
        criticalValueMax: 100,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'PT',
        name: 'Prothrombin Time',
        category: 'Hematology',
        subCategory: 'Coagulation',
        mrp: 300,
        b2bPrice: 200,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Citrate (Blue top)',
        turnaroundTime: 4,
        methodology: 'Automated Coagulation Analyzer',
        normalRangeMale: '11-13.5 seconds, INR: 0.8-1.1',
        normalRangeFemale: '11-13.5 seconds, INR: 0.8-1.1',
        normalRangeChild: '11-15 seconds',
        unit: 'seconds',
        criticalValueMin: null,
        criticalValueMax: 30,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'APTT',
        name: 'Activated Partial Thromboplastin Time',
        category: 'Hematology',
        subCategory: 'Coagulation',
        mrp: 300,
        b2bPrice: 200,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Citrate (Blue top)',
        turnaroundTime: 4,
        methodology: 'Automated Coagulation Analyzer',
        normalRangeMale: '25-35 seconds',
        normalRangeFemale: '25-35 seconds',
        normalRangeChild: '25-40 seconds',
        unit: 'seconds',
        criticalValueMin: null,
        criticalValueMax: 80,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== MICROBIOLOGY ====================
    {
        code: 'URINE_C',
        name: 'Urine Culture & Sensitivity',
        category: 'Microbiology',
        subCategory: 'Culture',
        mrp: 600,
        b2bPrice: 450,
        homeCollectionCharge: 0,
        sampleType: 'Urine',
        sampleVolume: '10ml',
        container: 'Sterile Container',
        turnaroundTime: 48,
        methodology: 'Culture',
        normalRangeMale: 'No Growth',
        normalRangeFemale: 'No Growth',
        normalRangeChild: 'No Growth',
        unit: 'CFU/ml',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'BLOOD_C',
        name: 'Blood Culture & Sensitivity',
        category: 'Microbiology',
        subCategory: 'Culture',
        mrp: 1200,
        b2bPrice: 900,
        homeCollectionCharge: 100,
        sampleType: 'Blood',
        sampleVolume: '5ml',
        container: 'Blood Culture Bottle',
        turnaroundTime: 72,
        methodology: 'Automated Blood Culture System',
        normalRangeMale: 'No Growth',
        normalRangeFemale: 'No Growth',
        normalRangeChild: 'No Growth',
        unit: 'Growth/No Growth',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'WIDAL',
        name: 'Widal Test (Typhoid)',
        category: 'Microbiology',
        subCategory: 'Serology',
        mrp: 300,
        b2bPrice: 200,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 6,
        methodology: 'Tube Agglutination',
        normalRangeMale: 'TO < 1:80, TH < 1:80',
        normalRangeFemale: 'TO < 1:80, TH < 1:80',
        normalRangeChild: 'TO < 1:80, TH < 1:80',
        unit: 'Titre',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== SEROLOGY ====================
    {
        code: 'HIV',
        name: 'HIV 1 & 2 Antibody',
        category: 'Serology',
        subCategory: 'Infectious Disease',
        mrp: 500,
        b2bPrice: 350,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '3ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'ELISA',
        normalRangeMale: 'Non-Reactive',
        normalRangeFemale: 'Non-Reactive',
        normalRangeChild: 'Non-Reactive',
        unit: 'Reactive/Non-Reactive',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        requiresConsent: true,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'HBSAG',
        name: 'Hepatitis B Surface Antigen',
        category: 'Serology',
        subCategory: 'Infectious Disease',
        mrp: 400,
        b2bPrice: 300,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'ELISA',
        normalRangeMale: 'Non-Reactive',
        normalRangeFemale: 'Non-Reactive',
        normalRangeChild: 'Non-Reactive',
        unit: 'Reactive/Non-Reactive',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'HCV',
        name: 'Hepatitis C Virus Antibody',
        category: 'Serology',
        subCategory: 'Infectious Disease',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'ELISA',
        normalRangeMale: 'Non-Reactive',
        normalRangeFemale: 'Non-Reactive',
        normalRangeChild: 'Non-Reactive',
        unit: 'Reactive/Non-Reactive',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== URINE ANALYSIS ====================
    {
        code: 'URINE_R',
        name: 'Urine Routine & Microscopy',
        category: 'Clinical Pathology',
        subCategory: 'Urine',
        mrp: 200,
        b2bPrice: 150,
        homeCollectionCharge: 0,
        sampleType: 'Urine',
        sampleVolume: '10ml',
        container: 'Sterile Container',
        turnaroundTime: 4,
        methodology: 'Microscopy',
        normalRangeMale: 'pH: 5.0-7.0, Specific Gravity: 1.010-1.025',
        normalRangeFemale: 'pH: 5.0-7.0, Specific Gravity: 1.010-1.025',
        normalRangeChild: 'pH: 5.0-7.0, Specific Gravity: 1.010-1.025',
        unit: 'Various',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== HORMONES ====================
    {
        code: 'VITAMIN_D',
        name: 'Vitamin D (25-OH)',
        category: 'Biochemistry',
        subCategory: 'Vitamins',
        mrp: 1500,
        b2bPrice: 1200,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 24,
        methodology: 'CLIA',
        normalRangeMale: '30-100 ng/mL',
        normalRangeFemale: '30-100 ng/mL',
        normalRangeChild: '30-100 ng/mL',
        unit: 'ng/mL',
        criticalValueMin: 10,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'VITAMIN_B12',
        name: 'Vitamin B12',
        category: 'Biochemistry',
        subCategory: 'Vitamins',
        mrp: 1000,
        b2bPrice: 800,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 24,
        methodology: 'CLIA',
        normalRangeMale: '200-900 pg/mL',
        normalRangeFemale: '200-900 pg/mL',
        normalRangeChild: '200-900 pg/mL',
        unit: 'pg/mL',
        criticalValueMin: 150,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== CARDIAC MARKERS ====================
    {
        code: 'TROPONIN_I',
        name: 'Troponin I',
        category: 'Biochemistry',
        subCategory: 'Cardiac',
        mrp: 1200,
        b2bPrice: 900,
        homeCollectionCharge: 100,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 2,
        methodology: 'CLIA',
        normalRangeMale: '< 0.04 ng/mL',
        normalRangeFemale: '< 0.04 ng/mL',
        normalRangeChild: '< 0.04 ng/mL',
        unit: 'ng/mL',
        criticalValueMin: null,
        criticalValueMax: 10,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== TUMOR MARKERS ====================
    {
        code: 'PSA',
        name: 'Prostate Specific Antigen',
        category: 'Biochemistry',
        subCategory: 'Tumor Markers',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 24,
        methodology: 'CLIA',
        normalRangeMale: '< 4.0 ng/mL',
        normalRangeFemale: 'N/A',
        normalRangeChild: 'N/A',
        unit: 'ng/mL',
        criticalValueMin: null,
        criticalValueMax: 100,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== ELECTROLYTES ====================
    {
        code: 'ELECTROLYTES',
        name: 'Serum Electrolytes',
        category: 'Biochemistry',
        subCategory: 'Electrolytes',
        mrp: 600,
        b2bPrice: 450,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 6,
        methodology: 'ISE',
        normalRangeMale: 'Na: 135-145 mmol/L, K: 3.5-5.0 mmol/L, Cl: 98-107 mmol/L',
        normalRangeFemale: 'Na: 135-145 mmol/L, K: 3.5-5.0 mmol/L, Cl: 98-107 mmol/L',
        normalRangeChild: 'Na: 135-145 mmol/L, K: 3.5-5.0 mmol/L, Cl: 98-107 mmol/L',
        unit: 'mmol/L',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== STOOL ANALYSIS ====================
    {
        code: 'STOOL_R',
        name: 'Stool Routine & Microscopy',
        category: 'Clinical Pathology',
        subCategory: 'Stool',
        mrp: 200,
        b2bPrice: 150,
        homeCollectionCharge: 0,
        sampleType: 'Stool',
        sampleVolume: '5g',
        container: 'Sterile Container',
        turnaroundTime: 6,
        methodology: 'Microscopy',
        normalRangeMale: 'No Parasites, No Blood',
        normalRangeFemale: 'No Parasites, No Blood',
        normalRangeChild: 'No Parasites, No Blood',
        unit: 'Various',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== PREGNANCY ====================
    {
        code: 'BETA_HCG',
        name: 'Beta HCG (Pregnancy Test)',
        category: 'Biochemistry',
        subCategory: 'Pregnancy',
        mrp: 500,
        b2bPrice: 350,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'CLIA',
        normalRangeMale: '< 5 mIU/mL',
        normalRangeFemale: 'Non-pregnant: < 5 mIU/mL, Pregnant: Varies by week',
        normalRangeChild: '< 5 mIU/mL',
        unit: 'mIU/mL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== IRON STUDIES ====================
    {
        code: 'IRON',
        name: 'Serum Iron',
        category: 'Biochemistry',
        subCategory: 'Iron Studies',
        mrp: 400,
        b2bPrice: 300,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'Colorimetric',
        normalRangeMale: '60-170 µg/dL',
        normalRangeFemale: '50-150 µg/dL',
        normalRangeChild: '50-120 µg/dL',
        unit: 'µg/dL',
        criticalValueMin: 20,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: true,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'FERRITIN',
        name: 'Serum Ferritin',
        category: 'Biochemistry',
        subCategory: 'Iron Studies',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 24,
        methodology: 'CLIA',
        normalRangeMale: '20-250 ng/mL',
        normalRangeFemale: '10-120 ng/mL',
        normalRangeChild: '7-140 ng/mL',
        unit: 'ng/mL',
        criticalValueMin: 10,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== COVID-19 ====================
    {
        code: 'COVID_RT_PCR',
        name: 'COVID-19 RT-PCR',
        category: 'Microbiology',
        subCategory: 'Molecular',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 100,
        sampleType: 'Nasopharyngeal Swab',
        sampleVolume: '1 swab',
        container: 'VTM',
        turnaroundTime: 24,
        methodology: 'RT-PCR',
        normalRangeMale: 'Negative',
        normalRangeFemale: 'Negative',
        normalRangeChild: 'Negative',
        unit: 'Detected/Not Detected',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'COVID_ANTIBODY',
        name: 'COVID-19 Antibody (IgG)',
        category: 'Serology',
        subCategory: 'Infectious Disease',
        mrp: 600,
        b2bPrice: 450,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'CLIA',
        normalRangeMale: '< 1.0 AU/mL (Non-Reactive)',
        normalRangeFemale: '< 1.0 AU/mL (Non-Reactive)',
        normalRangeChild: '< 1.0 AU/mL (Non-Reactive)',
        unit: 'AU/mL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== DENGUE ====================
    {
        code: 'DENGUE_NS1',
        name: 'Dengue NS1 Antigen',
        category: 'Serology',
        subCategory: 'Infectious Disease',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 6,
        methodology: 'ELISA',
        normalRangeMale: 'Non-Reactive',
        normalRangeFemale: 'Non-Reactive',
        normalRangeChild: 'Non-Reactive',
        unit: 'Reactive/Non-Reactive',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'DENGUE_IGM',
        name: 'Dengue IgM Antibody',
        category: 'Serology',
        subCategory: 'Infectious Disease',
        mrp: 700,
        b2bPrice: 500,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 6,
        methodology: 'ELISA',
        normalRangeMale: 'Non-Reactive',
        normalRangeFemale: 'Non-Reactive',
        normalRangeChild: 'Non-Reactive',
        unit: 'Reactive/Non-Reactive',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== MALARIA ====================
    {
        code: 'MALARIA_ANTIGEN',
        name: 'Malaria Antigen (Pf/Pv)',
        category: 'Microbiology',
        subCategory: 'Parasitology',
        mrp: 400,
        b2bPrice: 300,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'EDTA (Purple top)',
        turnaroundTime: 4,
        methodology: 'Rapid Card Test',
        normalRangeMale: 'Negative',
        normalRangeFemale: 'Negative',
        normalRangeChild: 'Negative',
        unit: 'Positive/Negative',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== RHEUMATOLOGY ====================
    {
        code: 'RA_FACTOR',
        name: 'Rheumatoid Factor (RA Factor)',
        category: 'Serology',
        subCategory: 'Rheumatology',
        mrp: 500,
        b2bPrice: 350,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 12,
        methodology: 'Nephelometry',
        normalRangeMale: '< 20 IU/mL',
        normalRangeFemale: '< 20 IU/mL',
        normalRangeChild: '< 20 IU/mL',
        unit: 'IU/mL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'CRP',
        name: 'C-Reactive Protein',
        category: 'Biochemistry',
        subCategory: 'Inflammatory Markers',
        mrp: 400,
        b2bPrice: 300,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'Immunoturbidimetry',
        normalRangeMale: '< 5 mg/L',
        normalRangeFemale: '< 5 mg/L',
        normalRangeChild: '< 5 mg/L',
        unit: 'mg/L',
        criticalValueMin: null,
        criticalValueMax: 200,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== ALLERGY ====================
    {
        code: 'IGE_TOTAL',
        name: 'Total IgE',
        category: 'Biochemistry',
        subCategory: 'Allergy',
        mrp: 800,
        b2bPrice: 600,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 24,
        methodology: 'CLIA',
        normalRangeMale: '< 100 IU/mL',
        normalRangeFemale: '< 100 IU/mL',
        normalRangeChild: '< 200 IU/mL',
        unit: 'IU/mL',
        criticalValueMin: null,
        criticalValueMax: null,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== CALCIUM & BONE ====================
    {
        code: 'CALCIUM',
        name: 'Serum Calcium',
        category: 'Biochemistry',
        subCategory: 'Bone Markers',
        mrp: 250,
        b2bPrice: 180,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 6,
        methodology: 'Colorimetric',
        normalRangeMale: '8.5-10.5 mg/dL',
        normalRangeFemale: '8.5-10.5 mg/dL',
        normalRangeChild: '9.0-11.0 mg/dL',
        unit: 'mg/dL',
        criticalValueMin: 6.0,
        criticalValueMax: 13.0,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },

    // ==================== PANCREATIC ====================
    {
        code: 'AMYLASE',
        name: 'Serum Amylase',
        category: 'Biochemistry',
        subCategory: 'Pancreatic',
        mrp: 400,
        b2bPrice: 300,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'Enzymatic',
        normalRangeMale: '30-110 U/L',
        normalRangeFemale: '30-110 U/L',
        normalRangeChild: '30-110 U/L',
        unit: 'U/L',
        criticalValueMin: null,
        criticalValueMax: 1000,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    },
    {
        code: 'LIPASE',
        name: 'Serum Lipase',
        category: 'Biochemistry',
        subCategory: 'Pancreatic',
        mrp: 500,
        b2bPrice: 350,
        homeCollectionCharge: 50,
        sampleType: 'Blood',
        sampleVolume: '2ml',
        container: 'Serum (Red top)',
        turnaroundTime: 8,
        methodology: 'Enzymatic',
        normalRangeMale: '0-60 U/L',
        normalRangeFemale: '0-60 U/L',
        normalRangeChild: '0-60 U/L',
        unit: 'U/L',
        criticalValueMin: null,
        criticalValueMax: 600,
        nablAccredited: true,
        requiresFasting: false,
        isActive: true,
        gstRate: 5.0,
        hsnCode: '9021'
    }
]

// ==================== TEST PARAMETERS ====================
// CBC Parameters with Reference Ranges
const CBC_PARAMETERS = [
    {
        code: 'WBC', name: 'White Blood Cell Count', dataType: 'number', unit: 'x10^9/L',
        minValue: 2.0, maxValue: 30.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: 4.0, maxValue: 11.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 5.0, maxValue: 15.0 }
        ]
    },
    {
        code: 'RBC', name: 'Red Blood Cell Count', dataType: 'number', unit: 'x10^12/L',
        minValue: 2.0, maxValue: 8.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 4.5, maxValue: 5.5 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 4.0, maxValue: 5.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 3.8, maxValue: 5.5 }
        ]
    },
    {
        code: 'HGB', name: 'Hemoglobin', dataType: 'number', unit: 'g/dL',
        minValue: 5.0, maxValue: 20.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 13.0, maxValue: 17.0 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 12.0, maxValue: 15.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 11.0, maxValue: 16.0 }
        ]
    },
    {
        code: 'HCT', name: 'Hematocrit', dataType: 'number', unit: '%',
        minValue: 15.0, maxValue: 60.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 40.0, maxValue: 54.0 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 36.0, maxValue: 46.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 32.0, maxValue: 48.0 }
        ]
    },
    {
        code: 'MCV', name: 'Mean Corpuscular Volume', dataType: 'number', unit: 'fL',
        minValue: 50.0, maxValue: 120.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 80.0, maxValue: 100.0 }]
    },
    {
        code: 'MCH', name: 'Mean Corpuscular Hemoglobin', dataType: 'number', unit: 'pg',
        minValue: 15.0, maxValue: 40.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 27.0, maxValue: 32.0 }]
    },
    {
        code: 'MCHC', name: 'Mean Corpuscular Hemoglobin Concentration', dataType: 'number', unit: 'g/dL',
        minValue: 25.0, maxValue: 40.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 32.0, maxValue: 36.0 }]
    },
    {
        code: 'PLT', name: 'Platelet Count', dataType: 'number', unit: 'x10^9/L',
        minValue: 20.0, maxValue: 1000.0, groupName: 'Complete Blood Count',
        isMandatory: true, isCritical: true,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 150.0, maxValue: 450.0 }]
    },
    {
        code: 'NEUT', name: 'Neutrophils', dataType: 'number', unit: '%',
        minValue: 0.0, maxValue: 100.0, groupName: 'Differential Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 40.0, maxValue: 75.0 }]
    },
    {
        code: 'LYMPH', name: 'Lymphocytes', dataType: 'number', unit: '%',
        minValue: 0.0, maxValue: 100.0, groupName: 'Differential Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 20.0, maxValue: 45.0 }]
    },
    {
        code: 'MONO', name: 'Monocytes', dataType: 'number', unit: '%',
        minValue: 0.0, maxValue: 100.0, groupName: 'Differential Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 2.0, maxValue: 10.0 }]
    },
    {
        code: 'EOS', name: 'Eosinophils', dataType: 'number', unit: '%',
        minValue: 0.0, maxValue: 100.0, groupName: 'Differential Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 1.0, maxValue: 6.0 }]
    },
    {
        code: 'BASO', name: 'Basophils', dataType: 'number', unit: '%',
        minValue: 0.0, maxValue: 100.0, groupName: 'Differential Count',
        isMandatory: true, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 0.0, maxValue: 2.0 }]
    }
]

// Lipid Profile Parameters with Reference Ranges
const LIPID_PARAMETERS = [
    {
        code: 'CHOL', name: 'Total Cholesterol', dataType: 'number', unit: 'mg/dL',
        minValue: 50.0, maxValue: 500.0, groupName: 'Lipid Profile',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: null, maxValue: 200.0, textValue: 'Desirable: <200, Borderline: 200-239, High: ≥240' },
            { ageMin: 0, ageMax: 17, gender: null, minValue: null, maxValue: 170.0 }
        ]
    },
    {
        code: 'TRIG', name: 'Triglycerides', dataType: 'number', unit: 'mg/dL',
        minValue: 20.0, maxValue: 1000.0, groupName: 'Lipid Profile',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: null, maxValue: 150.0, textValue: 'Normal: <150, Borderline: 150-199, High: 200-499, Very High: ≥500' }
        ]
    },
    {
        code: 'HDL', name: 'HDL Cholesterol', dataType: 'number', unit: 'mg/dL',
        minValue: 10.0, maxValue: 150.0, groupName: 'Lipid Profile',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 40.0, maxValue: null, textValue: 'Low: <40, Normal: ≥40, High: ≥60' },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 50.0, maxValue: null, textValue: 'Low: <50, Normal: ≥50, High: ≥60' },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 35.0, maxValue: null }
        ]
    },
    {
        code: 'LDL', name: 'LDL Cholesterol', dataType: 'number', unit: 'mg/dL',
        minValue: 20.0, maxValue: 400.0, groupName: 'Lipid Profile',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: null, maxValue: 100.0, textValue: 'Optimal: <100, Near Optimal: 100-129, Borderline: 130-159, High: 160-189, Very High: ≥190' },
            { ageMin: 0, ageMax: 17, gender: null, minValue: null, maxValue: 110.0 }
        ]
    },
    {
        code: 'VLDL', name: 'VLDL Cholesterol', dataType: 'number', unit: 'mg/dL',
        minValue: 5.0, maxValue: 200.0, groupName: 'Lipid Profile',
        isMandatory: false, isCritical: false,
        referenceRanges: [{ ageMin: 0, ageMax: null, gender: null, minValue: 5.0, maxValue: 40.0 }]
    },
    {
        code: 'CHOL_HDL_RATIO', name: 'Total Cholesterol/HDL Ratio', dataType: 'number', unit: 'ratio',
        minValue: 1.0, maxValue: 15.0, groupName: 'Lipid Profile',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: null, maxValue: 5.0, textValue: 'Optimal: <3.5, Acceptable: 3.5-5.0, High Risk: >5.0' },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: null, maxValue: 4.5, textValue: 'Optimal: <3.0, Acceptable: 3.0-4.5, High Risk: >4.5' }
        ]
    },
    {
        code: 'NON_HDL', name: 'Non-HDL Cholesterol', dataType: 'number', unit: 'mg/dL',
        minValue: 30.0, maxValue: 400.0, groupName: 'Lipid Profile',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: null, maxValue: 130.0, textValue: 'Optimal: <130, Near Optimal: 130-159, Borderline: 160-189, High: 190-219, Very High: ≥220' }
        ]
    }
]

// LFT (Liver Function Test) Parameters
const LFT_PARAMETERS = [
    {
        code: 'SGOT', name: 'SGOT (AST)', dataType: 'number', unit: 'U/L',
        minValue: 0.0, maxValue: 500.0, groupName: 'Liver Enzymes',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 5.0, maxValue: 40.0 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 5.0, maxValue: 35.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 15.0, maxValue: 60.0 }
        ]
    },
    {
        code: 'SGPT', name: 'SGPT (ALT)', dataType: 'number', unit: 'U/L',
        minValue: 0.0, maxValue: 500.0, groupName: 'Liver Enzymes',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 7.0, maxValue: 56.0 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 7.0, maxValue: 45.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 10.0, maxValue: 45.0 }
        ]
    },
    {
        code: 'ALP', name: 'Alkaline Phosphatase', dataType: 'number', unit: 'U/L',
        minValue: 0.0, maxValue: 1000.0, groupName: 'Liver Enzymes',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 40.0, maxValue: 150.0 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 35.0, maxValue: 104.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 100.0, maxValue: 320.0 }
        ]
    },
    {
        code: 'BILI_TOTAL', name: 'Bilirubin Total', dataType: 'number', unit: 'mg/dL',
        minValue: 0.0, maxValue: 30.0, groupName: 'Bilirubin',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 0.3, maxValue: 1.2 }
        ]
    },
    {
        code: 'BILI_DIRECT', name: 'Bilirubin Direct', dataType: 'number', unit: 'mg/dL',
        minValue: 0.0, maxValue: 20.0, groupName: 'Bilirubin',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 0.0, maxValue: 0.3 }
        ]
    },
    {
        code: 'BILI_INDIRECT', name: 'Bilirubin Indirect', dataType: 'number', unit: 'mg/dL',
        minValue: 0.0, maxValue: 20.0, groupName: 'Bilirubin',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 0.1, maxValue: 0.9 }
        ]
    },
    {
        code: 'TOTAL_PROTEIN', name: 'Total Protein', dataType: 'number', unit: 'g/dL',
        minValue: 3.0, maxValue: 12.0, groupName: 'Proteins',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 6.0, maxValue: 8.3 }
        ]
    },
    {
        code: 'ALBUMIN', name: 'Albumin', dataType: 'number', unit: 'g/dL',
        minValue: 1.0, maxValue: 7.0, groupName: 'Proteins',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 3.5, maxValue: 5.5 }
        ]
    },
    {
        code: 'GLOBULIN', name: 'Globulin', dataType: 'number', unit: 'g/dL',
        minValue: 1.0, maxValue: 6.0, groupName: 'Proteins',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 2.0, maxValue: 3.5 }
        ]
    },
    {
        code: 'AG_RATIO', name: 'A/G Ratio', dataType: 'number', unit: 'ratio',
        minValue: 0.5, maxValue: 3.0, groupName: 'Proteins',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 1.0, maxValue: 2.5 }
        ]
    }
]

// KFT (Kidney Function Test) Parameters
const KFT_PARAMETERS = [
    {
        code: 'UREA', name: 'Blood Urea', dataType: 'number', unit: 'mg/dL',
        minValue: 5.0, maxValue: 200.0, groupName: 'Kidney Function',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: 15.0, maxValue: 40.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 10.0, maxValue: 40.0 }
        ]
    },
    {
        code: 'CREATININE', name: 'Serum Creatinine', dataType: 'number', unit: 'mg/dL',
        minValue: 0.2, maxValue: 15.0, groupName: 'Kidney Function',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 0.7, maxValue: 1.3 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 0.6, maxValue: 1.1 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 0.3, maxValue: 0.7 }
        ]
    },
    {
        code: 'URIC_ACID', name: 'Uric Acid', dataType: 'number', unit: 'mg/dL',
        minValue: 1.0, maxValue: 15.0, groupName: 'Kidney Function',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: 'male', minValue: 3.5, maxValue: 7.2 },
            { ageMin: 18, ageMax: null, gender: 'female', minValue: 2.6, maxValue: 6.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 2.0, maxValue: 5.5 }
        ]
    },
    {
        code: 'BUN', name: 'Blood Urea Nitrogen', dataType: 'number', unit: 'mg/dL',
        minValue: 3.0, maxValue: 100.0, groupName: 'Kidney Function',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 7.0, maxValue: 20.0 }
        ]
    },
    {
        code: 'BUN_CREAT_RATIO', name: 'BUN/Creatinine Ratio', dataType: 'number', unit: 'ratio',
        minValue: 5.0, maxValue: 50.0, groupName: 'Kidney Function',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 10.0, maxValue: 20.0 }
        ]
    }
]

// Thyroid Profile Parameters
const THYROID_PARAMETERS = [
    {
        code: 'TSH_PARAM', name: 'TSH', dataType: 'number', unit: 'mIU/L',
        minValue: 0.01, maxValue: 50.0, groupName: 'Thyroid Function',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: 0.4, maxValue: 4.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 0.7, maxValue: 6.4 }
        ]
    },
    {
        code: 'T3_PARAM', name: 'T3 Total', dataType: 'number', unit: 'ng/dL',
        minValue: 20.0, maxValue: 500.0, groupName: 'Thyroid Function',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: 80.0, maxValue: 200.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 100.0, maxValue: 260.0 }
        ]
    },
    {
        code: 'T4_PARAM', name: 'T4 Total', dataType: 'number', unit: 'µg/dL',
        minValue: 2.0, maxValue: 25.0, groupName: 'Thyroid Function',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 18, ageMax: null, gender: null, minValue: 4.5, maxValue: 12.0 },
            { ageMin: 0, ageMax: 17, gender: null, minValue: 6.0, maxValue: 13.5 }
        ]
    }
]

// Electrolytes Parameters
const ELECTROLYTES_PARAMETERS = [
    {
        code: 'SODIUM', name: 'Sodium (Na+)', dataType: 'number', unit: 'mmol/L',
        minValue: 100.0, maxValue: 180.0, groupName: 'Electrolytes',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 135.0, maxValue: 145.0 }
        ]
    },
    {
        code: 'POTASSIUM', name: 'Potassium (K+)', dataType: 'number', unit: 'mmol/L',
        minValue: 2.0, maxValue: 8.0, groupName: 'Electrolytes',
        isMandatory: true, isCritical: true,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 3.5, maxValue: 5.0 }
        ]
    },
    {
        code: 'CHLORIDE', name: 'Chloride (Cl-)', dataType: 'number', unit: 'mmol/L',
        minValue: 80.0, maxValue: 130.0, groupName: 'Electrolytes',
        isMandatory: true, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 98.0, maxValue: 107.0 }
        ]
    },
    {
        code: 'BICARBONATE', name: 'Bicarbonate (HCO3-)', dataType: 'number', unit: 'mmol/L',
        minValue: 10.0, maxValue: 50.0, groupName: 'Electrolytes',
        isMandatory: false, isCritical: false,
        referenceRanges: [
            { ageMin: 0, ageMax: null, gender: null, minValue: 22.0, maxValue: 29.0 }
        ]
    }
]

async function seedLabTests(tenantId) {
    console.log(`🌱 Seeding lab tests for tenant: ${tenantId}`)

    const prisma = new PrismaClient()

    try {
        // Seed lab tests
        for (const test of LAB_TESTS) {
            try {
                await prisma.labTest.upsert({
                    where: { code: test.code },
                    update: { ...test, tenantId },
                    create: { ...test, tenantId }
                })
                console.log(`✅ Seeded: ${test.code} - ${test.name}`)
            } catch (error) {
                console.error(`❌ Error seeding ${test.code}:`, error.message)
            }
        }

        console.log(`\n🎉 Successfully seeded ${LAB_TESTS.length} lab tests!`)

        // Seed test parameters for CBC
        const cbcTest = await prisma.labTest.findFirst({
            where: { code: 'CBC', tenantId }
        })

        if (cbcTest) {
            console.log(`\n📊 Seeding CBC parameters...`)
            for (const param of CBC_PARAMETERS) {
                const ranges = param.referenceRanges
                delete param.referenceRanges

                const createdParam = await prisma.testParameter.upsert({
                    where: {
                        testId_code: {
                            testId: cbcTest.id,
                            code: param.code
                        }
                    },
                    update: { ...param },
                    create: {
                        ...param,
                        testId: cbcTest.id,
                        tenantId
                    }
                })

                // Delete existing ranges and create new ones
                await prisma.testParameterReferenceRange.deleteMany({
                    where: { parameterId: createdParam.id }
                })

                for (const range of ranges) {
                    await prisma.testParameterReferenceRange.create({
                        data: {
                            parameterId: createdParam.id,
                            ...range
                        }
                    })
                }

                console.log(`  ✅ ${param.code} - ${param.name} (${ranges.length} ranges)`)
            }
        }

        // Seed test parameters for Lipid Profile
        const lipidTest = await prisma.labTest.findFirst({
            where: { code: 'LIPID', tenantId }
        })

        if (lipidTest) {
            console.log(`\n💊 Seeding Lipid Profile parameters...`)
            for (const param of LIPID_PARAMETERS) {
                const ranges = param.referenceRanges
                delete param.referenceRanges

                const createdParam = await prisma.testParameter.upsert({
                    where: {
                        testId_code: {
                            testId: lipidTest.id,
                            code: param.code
                        }
                    },
                    update: { ...param },
                    create: {
                        ...param,
                        testId: lipidTest.id,
                        tenantId
                    }
                })

                // Delete existing ranges and create new ones
                await prisma.testParameterReferenceRange.deleteMany({
                    where: { parameterId: createdParam.id }
                })

                for (const range of ranges) {
                    await prisma.testParameterReferenceRange.create({
                        data: {
                            parameterId: createdParam.id,
                            ...range
                        }
                    })
                }

                console.log(`  ✅ ${param.code} - ${param.name} (${ranges.length} ranges)`)
            }
        }

        // Seed test parameters for LFT
        const lftTest = await prisma.labTest.findFirst({
            where: { code: 'LFT', tenantId }
        })

        if (lftTest) {
            console.log(`\n🫀 Seeding LFT parameters...`)
            for (const param of LFT_PARAMETERS) {
                const ranges = param.referenceRanges
                delete param.referenceRanges

                const createdParam = await prisma.testParameter.upsert({
                    where: {
                        testId_code: {
                            testId: lftTest.id,
                            code: param.code
                        }
                    },
                    update: { ...param },
                    create: {
                        ...param,
                        testId: lftTest.id,
                        tenantId
                    }
                })

                await prisma.testParameterReferenceRange.deleteMany({
                    where: { parameterId: createdParam.id }
                })

                for (const range of ranges) {
                    await prisma.testParameterReferenceRange.create({
                        data: {
                            parameterId: createdParam.id,
                            ...range
                        }
                    })
                }

                console.log(`  ✅ ${param.code} - ${param.name} (${ranges.length} ranges)`)
            }
        }

        // Seed test parameters for KFT
        const kftTest = await prisma.labTest.findFirst({
            where: { code: 'KFT', tenantId }
        })

        if (kftTest) {
            console.log(`\n🫘 Seeding KFT parameters...`)
            for (const param of KFT_PARAMETERS) {
                const ranges = param.referenceRanges
                delete param.referenceRanges

                const createdParam = await prisma.testParameter.upsert({
                    where: {
                        testId_code: {
                            testId: kftTest.id,
                            code: param.code
                        }
                    },
                    update: { ...param },
                    create: {
                        ...param,
                        testId: kftTest.id,
                        tenantId
                    }
                })

                await prisma.testParameterReferenceRange.deleteMany({
                    where: { parameterId: createdParam.id }
                })

                for (const range of ranges) {
                    await prisma.testParameterReferenceRange.create({
                        data: {
                            parameterId: createdParam.id,
                            ...range
                        }
                    })
                }

                console.log(`  ✅ ${param.code} - ${param.name} (${ranges.length} ranges)`)
            }
        }

        // Seed test parameters for Thyroid Profile (using TSH test as base)
        const tshTest = await prisma.labTest.findFirst({
            where: { code: 'TSH', tenantId }
        })

        if (tshTest) {
            console.log(`\n🦋 Seeding Thyroid Profile parameters...`)
            for (const param of THYROID_PARAMETERS) {
                const ranges = param.referenceRanges
                delete param.referenceRanges

                const createdParam = await prisma.testParameter.upsert({
                    where: {
                        testId_code: {
                            testId: tshTest.id,
                            code: param.code
                        }
                    },
                    update: { ...param },
                    create: {
                        ...param,
                        testId: tshTest.id,
                        tenantId
                    }
                })

                await prisma.testParameterReferenceRange.deleteMany({
                    where: { parameterId: createdParam.id }
                })

                for (const range of ranges) {
                    await prisma.testParameterReferenceRange.create({
                        data: {
                            parameterId: createdParam.id,
                            ...range
                        }
                    })
                }

                console.log(`  ✅ ${param.code} - ${param.name} (${ranges.length} ranges)`)
            }
        }

        // Seed test parameters for Electrolytes
        const electroTest = await prisma.labTest.findFirst({
            where: { code: 'ELECTROLYTES', tenantId }
        })

        if (electroTest) {
            console.log(`\n⚡ Seeding Electrolytes parameters...`)
            for (const param of ELECTROLYTES_PARAMETERS) {
                const ranges = param.referenceRanges
                delete param.referenceRanges

                const createdParam = await prisma.testParameter.upsert({
                    where: {
                        testId_code: {
                            testId: electroTest.id,
                            code: param.code
                        }
                    },
                    update: { ...param },
                    create: {
                        ...param,
                        testId: electroTest.id,
                        tenantId
                    }
                })

                await prisma.testParameterReferenceRange.deleteMany({
                    where: { parameterId: createdParam.id }
                })

                for (const range of ranges) {
                    await prisma.testParameterReferenceRange.create({
                        data: {
                            parameterId: createdParam.id,
                            ...range
                        }
                    })
                }

                console.log(`  ✅ ${param.code} - ${param.name} (${ranges.length} ranges)`)
            }
        }

        console.log(`\n✨ Test parameters seeded successfully!`)
    } catch (error) {
        console.error('❌ Error in seed process:', error)
        throw error
    } finally {
        await prisma.$disconnect()
    }
}

// Export for use in scripts
module.exports = {
    seedLabTests,
    LAB_TESTS,
    CBC_PARAMETERS,
    LIPID_PARAMETERS,
    LFT_PARAMETERS,
    KFT_PARAMETERS,
    THYROID_PARAMETERS,
    ELECTROLYTES_PARAMETERS
}

// Run if called directly
if (require.main === module) {
    const tenantId = process.argv[2]

    if (!tenantId) {
        console.error('❌ Please provide a tenant ID')
        console.log('Usage: node labtest.seed.js <tenantId>')
        process.exit(1)
    }

    seedLabTests(tenantId)
        .then(() => {
            console.log('\n✨ Seed completed successfully')
            process.exit(0)
        })
        .catch((error) => {
            console.error('\n💥 Seed failed:', error)
            process.exit(1)
        })
}

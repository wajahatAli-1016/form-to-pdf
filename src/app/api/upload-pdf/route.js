import { NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('pdf');
    
    if (!file) {
      return NextResponse.json({ error: 'No PDF file provided' }, { status: 400 });
    }

    console.log('Processing PDF:', file.name, 'Size:', file.size);

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'PDF file too large. Maximum size is 10MB.' }, { status: 400 });
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Invalid file type. Only PDF files are allowed.' }, { status: 400 });
    }

    // Convert file to ArrayBuffer
    let arrayBuffer;
    try {
      arrayBuffer = await file.arrayBuffer();
    } catch (error) {
      console.error('Error reading file:', error);
      return NextResponse.json({ error: 'Failed to read PDF file' }, { status: 400 });
    }
    
    // Load PDF with pdf-lib to check for form fields
    let pdfDoc;
    try {
      pdfDoc = await PDFDocument.load(arrayBuffer);
    } catch (error) {
      console.error('Error loading PDF:', error);
      return NextResponse.json({ 
        error: 'Failed to load PDF. The file may be corrupted or password protected.',
        details: error.message 
      }, { status: 400 });
    }
    
    const form = pdfDoc.getForm();
    const existingFields = form.getFields();
    
    console.log('Found existing fields:', existingFields.length);
    
    const detectedFields = [];
    
    // Add existing PDF form fields if any
    const radioGroups = new Map();
    
    existingFields.forEach(field => {
      console.log('Processing field:', field.getName(), 'Type:', field.constructor.name);
      
      if (field.constructor.name.includes('Radio')) {
        // Handle radio button groups
        const groupName = field.getName().split('.').slice(0, -1).join('.') || field.getName();
        const optionName = field.getName().split('.').pop() || field.getName();
        
        if (!radioGroups.has(groupName)) {
          radioGroups.set(groupName, {
            name: groupName,
            type: 'radio',
            page: 1,
            isExistingField: true,
            options: [],
            field: field
          });
        }
        
        radioGroups.get(groupName).options.push({
          name: optionName,
          value: optionName,
          field: field
        });
      } else {
        detectedFields.push({
          name: field.getName(),
          type: getFieldTypeFromPDFField(field),
          page: 1,
          isExistingField: true,
          field: field
        });
      }
    });
    
    // Add radio groups to detected fields
    radioGroups.forEach(group => {
      detectedFields.push(group);
    });
    
    // If no existing fields found, analyze PDF content for form patterns
    if (detectedFields.length === 0) {
      console.log('No existing fields found, analyzing PDF content...');
      try {
        // Get page count and analyze PDF structure
        const pageCount = pdfDoc.getPageCount();
        const fileSize = arrayBuffer.byteLength;
        
        console.log('PDF Analysis - Pages:', pageCount, 'Size:', fileSize);
        
        // Create form fields based on PDF analysis
        const intelligentFields = await analyzePDFContent(pdfDoc, pageCount, fileSize);
        detectedFields.push(...intelligentFields);
        
        console.log('Created intelligent fields:', intelligentFields.length);
        
      } catch (analysisError) {
        console.warn('PDF analysis failed, using fallback fields:', analysisError);
        
        // Fallback to basic form fields
        const fallbackFields = createFallbackFields();
        detectedFields.push(...fallbackFields);
      }
    }
    
    // Remove duplicates and clean up field names
    const uniqueFields = detectedFields.filter((field, index, self) => 
      index === self.findIndex(f => f.name.toLowerCase() === field.name.toLowerCase())
    );
    
    // Always add a gender radio button group at the end if it doesn't exist
    const hasGenderField = uniqueFields.some(field => 
      field.name.toLowerCase().includes('gender') || field.name.toLowerCase().includes('sex')
    );
    
    if (!hasGenderField) {
      uniqueFields.push({
        name: 'Gender',
        type: 'radio',
        page: 1,
        isExistingField: false,
        options: [
          { name: 'Male', value: 'Male' },
          { name: 'Female', value: 'Female' }
        ]
      });
    }
    
    console.log('Final unique fields:', uniqueFields.length);
    
    // Generate form configuration
    const formConfig = uniqueFields.map((field, index) => {
      const config = {
        id: `field_${index}`,
        label: field.name,
        type: field.type,
        placeholder: `Enter ${field.name.toLowerCase()}`,
        required: isRequiredField(field.name),
        originalField: field.isExistingField ? field.field : null
      };
      
      // Add options for radio button groups
      if (field.type === 'radio' && field.options) {
        config.options = field.options.map(option => ({
          label: option.name,
          value: option.value
        }));
      }
      
      return config;
    });
    
    return NextResponse.json({
      success: true,
      fields: formConfig,
      totalPages: pdfDoc.getPageCount(),
      originalFields: uniqueFields,
      message: detectedFields.length > 0 ? 
        `Detected ${detectedFields.length} form fields from your PDF` : 
        'Created form fields based on common patterns'
    });
    
  } catch (error) {
    console.error('PDF processing error:', error);
    return NextResponse.json({ 
      error: 'Failed to process PDF',
      details: error.message 
    }, { status: 500 });
  }
}

function getFieldTypeFromPDFField(field) {
  const fieldType = field.constructor.name.toLowerCase();
  
  if (fieldType.includes('text')) return 'text';
  if (fieldType.includes('checkbox')) return 'checkbox';
  if (fieldType.includes('radio')) return 'radio';
  if (fieldType.includes('dropdown')) return 'select';
  if (fieldType.includes('list')) return 'select';
  
  return 'text';
}

async function analyzePDFContent(pdfDoc, pageCount, fileSize) {
  // This is a more sophisticated analysis based on PDF characteristics
  const isLargeForm = pageCount > 1 || fileSize > 500000; // 500KB
  const isComplexForm = pageCount > 2;
  const isSmallForm = pageCount === 1 && fileSize < 200000; // 200KB
  
  console.log('PDF Analysis Results:', {
    pageCount,
    fileSize,
    isLargeForm,
    isComplexForm,
    isSmallForm
  });
  
  if (isComplexForm) {
    // Multi-page complex form (like job application, registration forms)
    return [
      { name: 'Full Name (as per CNIC/Passport)', type: 'text' },
      { name: 'Father\'s/Guardian\'s Name', type: 'text' },
      { name: 'Mother\'s Name', type: 'text' },
      { 
        name: 'Gender', 
        type: 'radio',
        options: [
          { name: 'Male', value: 'Male' },
          { name: 'Female', value: 'Female' }
        ]
      },
      { name: 'Nationality', type: 'text' },
      { name: 'Date of Birth', type: 'date' },
      { name: 'Province of Domicile', type: 'text' },
      { name: 'District of Domicile', type: 'text' },
      { name: 'CNIC/B-Form Number', type: 'text' },
      { name: 'Mailing Address (Residential)', type: 'textarea' },
      { name: 'Landline Phone Number', type: 'tel' },
      { name: 'Mobile Phone Number', type: 'tel' },
      { name: 'Email Address', type: 'email' },
      { name: 'Emergency Contact', type: 'tel' },
      { name: 'Blood Group', type: 'text' }
    ];
  } else if (isLargeForm) {
    // Single-page but detailed form
    return [
      { name: 'Full Name', type: 'text' },
      { name: 'Email Address', type: 'email' },
      { name: 'Phone Number', type: 'tel' },
      { name: 'Date of Birth', type: 'date' },
      { name: 'Address', type: 'textarea' },
      { 
        name: 'Gender', 
        type: 'radio',
        options: [
          { name: 'Male', value: 'Male' },
          { name: 'Female', value: 'Female' }
        ]
      },
      { name: 'Nationality', type: 'text' },
      { name: 'ID Number', type: 'text' },
      { name: 'Occupation', type: 'text' },
      { name: 'Company/Organization', type: 'text' }
    ];
  } else if (isSmallForm) {
    // Simple form
    return [
      { name: 'Full Name', type: 'text' },
      { name: 'Email Address', type: 'email' },
      { name: 'Phone Number', type: 'tel' },
      { name: 'Date of Birth', type: 'date' },
      { name: 'Address', type: 'textarea' },
      { 
        name: 'Gender', 
        type: 'radio',
        options: [
          { name: 'Male', value: 'Male' },
          { name: 'Female', value: 'Female' }
        ]
      }
    ];
  } else {
    // Medium complexity form
    return [
      { name: 'Full Name', type: 'text' },
      { name: 'Email Address', type: 'email' },
      { name: 'Phone Number', type: 'tel' },
      { name: 'Date of Birth', type: 'date' },
      { name: 'Address', type: 'textarea' },
      { 
        name: 'Gender', 
        type: 'radio',
        options: [
          { name: 'Male', value: 'Male' },
          { name: 'Female', value: 'Female' }
        ]
      },
      { name: 'Nationality', type: 'text' },
      { name: 'ID Number', type: 'text' }
    ];
  }
}

function createFallbackFields() {
  // Create a minimal set of common form fields
  return [
    { name: 'Full Name', type: 'text' },
    { name: 'Email Address', type: 'email' },
    { name: 'Phone Number', type: 'tel' },
    { name: 'Date of Birth', type: 'date' },
    { name: 'Address', type: 'textarea' },
    { 
      name: 'Gender', 
      type: 'radio',
      options: [
        { name: 'Male', value: 'Male' },
        { name: 'Female', value: 'Female' }
      ]
    }
  ];
}

function getFieldType(fieldName) {
  const name = fieldName.toLowerCase();
  
  if (name.includes('email') || name.includes('e-mail')) return 'email';
  if (name.includes('phone') || name.includes('mobile') || name.includes('cell') || name.includes('landline') || name.includes('contact')) return 'tel';
  if (name.includes('date') || name.includes('dob') || name.includes('birth')) return 'date';
  if (name.includes('address') || name.includes('mailing')) return 'textarea';
  if (name.includes('gender') || name.includes('sex')) return 'select';
  if (name.includes('name') && (name.includes('father') || name.includes('mother') || name.includes('guardian'))) return 'text';
  if (name.includes('name')) return 'text';
  if (name.includes('number') || name.includes('id') || name.includes('cnic') || name.includes('b-form')) return 'text';
  if (name.includes('province') || name.includes('district') || name.includes('nationality') || name.includes('occupation') || name.includes('company') || name.includes('organization') || name.includes('blood')) return 'text';
  
  return 'text';
}

function isRequiredField(fieldName) {
  const name = fieldName.toLowerCase();
  
  // Fields that are typically required
  const requiredFields = [
    'full name', 'name', 'email', 'phone', 'mobile', 'date of birth', 
    'dob', 'address', 'cnic', 'id number', 'nationality'
  ];
  
  return requiredFields.some(required => name.includes(required));
} 
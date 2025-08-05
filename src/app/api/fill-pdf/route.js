import { NextResponse } from 'next/server';
import { PDFDocument, PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, rgb, StandardFonts } from 'pdf-lib';
import { readFileSync } from 'fs';
import { join } from 'path';

export async function POST(request) {
  try {
    const body = await request.json();
    const { originalPdf, formData, fields } = body;
    
    if (!originalPdf || !formData) {
      return NextResponse.json({ error: 'Missing required data' }, { status: 400 });
    }

    console.log('Filling PDF with form data:', Object.keys(formData));
    console.log('Available fields:', fields?.length || 0);

    // Convert base64 PDF back to ArrayBuffer
    const base64Data = originalPdf.split(',')[1];
    const binaryString = atob(base64Data);
    const pdfBytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      pdfBytes[i] = binaryString.charCodeAt(i);
    }
    
    // Load the PDF document
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const form = pdfDoc.getForm();
    
    // Get existing form fields
    const existingFields = form.getFields();
    
    console.log('Existing PDF fields found:', existingFields.length);
    
    let filledFieldsCount = 0;
    
    // First, try to fill existing form fields
    existingFields.forEach(field => {
      const fieldName = field.getName().toLowerCase();
      console.log('Processing existing field:', fieldName);
      
      // Try to find matching data by field name
      const matchingData = Object.keys(formData).find(key => 
        key.toLowerCase().includes(fieldName) || fieldName.includes(key.toLowerCase())
      );
      
      if (matchingData && formData[matchingData]) {
        try {
          if (field instanceof PDFTextField) {
            field.setText(formData[matchingData]);
            console.log(`Filled text field ${fieldName} with: ${formData[matchingData]}`);
            filledFieldsCount++;
          } else if (field instanceof PDFCheckBox) {
            if (formData[matchingData].toLowerCase() === 'yes' || formData[matchingData].toLowerCase() === 'true') {
              field.check();
              console.log(`Checked checkbox ${fieldName}`);
            } else {
              field.uncheck();
              console.log(`Unchecked checkbox ${fieldName}`);
            }
            filledFieldsCount++;
          } else if (field instanceof PDFRadioGroup) {
            try {
              // Try to select the radio option directly
              field.select(formData[matchingData]);
              console.log(`Selected radio option ${fieldName}: ${formData[matchingData]}`);
              filledFieldsCount++;
            } catch (radioError) {
              console.warn(`Failed to select radio option directly for ${fieldName}:`, radioError);
              
              // Try alternative approach - find and select the specific radio button
              try {
                const radioOptions = field.getOptions();
                const selectedOption = radioOptions.find(option => 
                  option.toLowerCase().includes(formData[matchingData].toLowerCase()) ||
                  formData[matchingData].toLowerCase().includes(option.toLowerCase())
                );
                
                if (selectedOption) {
                  field.select(selectedOption);
                  console.log(`Selected radio option ${fieldName} via option matching: ${selectedOption}`);
                  filledFieldsCount++;
                }
              } catch (optionError) {
                console.warn(`Failed to select radio option via option matching for ${fieldName}:`, optionError);
              }
            }
          } else if (field instanceof PDFDropdown) {
            field.select(formData[matchingData]);
            console.log(`Selected dropdown option ${fieldName}: ${formData[matchingData]}`);
            filledFieldsCount++;
          }
        } catch (error) {
          console.warn(`Failed to fill field ${fieldName}:`, error);
        }
      } else {
        console.log(`No matching data found for field: ${fieldName}`);
      }
    });
    
    console.log(`Filled ${filledFieldsCount} existing fields`);
    
    // If no existing fields were filled, add text to the PDF at appropriate locations
    if (filledFieldsCount === 0) {
      console.log('No existing fields filled, adding text to PDF pages...');
      
      // Get all pages
      const pages = pdfDoc.getPages();
      
             // Embed standard font once
       const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
       
       // Load and embed the check mark PNG image
       let checkMarkImage;
       try {
         const imagePath = join(process.cwd(), 'public', 'check-mark.png');
         const imageBytes = readFileSync(imagePath);
         checkMarkImage = await pdfDoc.embedPng(imageBytes);
         console.log('Successfully loaded check mark PNG image');
       } catch (imageError) {
         console.warn('Failed to load check mark PNG, falling back to text:', imageError);
         checkMarkImage = null;
       }
      
      // Define intelligent field positions based on typical form layouts
      const fieldPositions = {
        'Full Name': { x: 200, y: 620, page: 0, width: 200 },
        'Email Address': { x: 200, y: 580, page: 0, width: 200 },
        'Phone Number': { x: 200, y: 540, page: 0, width: 150 },
        'Date of Birth': { x: 200, y: 500, page: 0, width: 120 },
        'Address': { x: 200, y: 470, page: 0, width: 300 },
        'Gender': { x: 220, y: 430, page: 0, width: 100 },
        'Nationality': { x: 200, y: 210, page: 0, width: 150 },
        'ID Number': { x: 200, y: 160, page: 0, width: 150 },
        'Occupation': { x: 200, y: 110, page: 0, width: 200 },
        'Company/Organization': { x: 200, y: 60, page: 0, width: 250 }
      };
      
      // Alternative positions for different page layouts
      const alternativePositions = {
        'Full Name': { x: 300, y: 650, page: 0, width: 200 },
        'Email Address': { x: 300, y: 600, page: 0, width: 200 },
        'Phone Number': { x: 300, y: 550, page: 0, width: 150 },
        'Date of Birth': { x: 300, y: 500, page: 0, width: 120 },
        'Address': { x: 300, y: 450, page: 0, width: 300 },
        'Gender': { x: 300, y: 400, page: 0, width: 100 },
        'Nationality': { x: 300, y: 350, page: 0, width: 150 },
        'ID Number': { x: 300, y: 300, page: 0, width: 150 },
        'Occupation': { x: 300, y: 250, page: 0, width: 200 },
        'Company/Organization': { x: 300, y: 200, page: 0, width: 250 }
      };
      
      // Add text to the PDF
      for (const [fieldId, value] of Object.entries(formData)) {
        if (value && value.trim()) {
          // Find the field label from the fields array
          const field = fields.find(f => f.id === fieldId);
          if (field) {
            const fieldLabel = field.label;
            let position = fieldPositions[fieldLabel];
            
            // If not found in primary positions, try alternative positions
            if (!position) {
              position = alternativePositions[fieldLabel];
            }
            
            // If still not found, create a dynamic position
            if (!position) {
              // Calculate position based on field index
              const fieldIndex = fields.findIndex(f => f.id === fieldId);
              const yOffset = 750 - (fieldIndex * 50);
              position = {
                x: 200,
                y: Math.max(yOffset, 100), // Ensure we don't go below 100
                page: 0,
                width: 200
              };
            }
            
                         if (position && pages[position.page]) {
               const page = pages[position.page];
               
                                               // Handle radio button selections by drawing just a dot "."
                if (field.type === 'radio') {
                  // Determine x position based on gender selection
                  let xPosition = position.x - 10; // Default position
                  
                  if (fieldLabel === 'Gender') {
                    if (value === 'Male') {
                      xPosition = position.x - 10; // Keep original position for Male
                    } else if (value === 'Female') {
                      xPosition = 337 - 10;
                    }
                  }
                  
                                     // Draw the check mark PNG image for selected radio options
                   if (checkMarkImage) {
                     // Draw the PNG image
                     page.drawImage(checkMarkImage, {
                       x: xPosition - 8, // Center the image
                       y: position.y - 8, // Center the image
                       width: 16,
                       height: 16
                     });
                     console.log(`Added radio selection check mark PNG for field "${fieldLabel}" (${value}) at position (${xPosition}, ${position.y})`);
                   } else {
                     // Fallback to text if image loading failed
                     page.drawText("o", {
                       x: xPosition,
                       y: position.y,
                       size: 16,
                       font: font,
                       color: rgb(0, 0, 0)
                     });
                     console.log(`Added radio selection "✓" (fallback) for field "${fieldLabel}" (${value}) at position (${xPosition}, ${position.y})`);
                   }
               } else {
                 // Add the text for non-radio fields
                 page.drawText(value.toString(), {
                   x: position.x,
                   y: position.y,
                   size: 12,
                   font: font,
                   color: rgb(0, 0, 0)
                 });
                 
                 console.log(`Added text "${value}" for field "${fieldLabel}" at position (${position.x}, ${position.y})`);
               }
             }
          }
        }
      }
    }
    
    // Save the filled PDF
    const filledPdfBytes = await pdfDoc.save();
    
    // Convert to base64 for sending back
    const filledPdfBase64 = `data:application/pdf;base64,${Buffer.from(filledPdfBytes).toString('base64')}`;
    
    return NextResponse.json({
      success: true,
      filledPdf: filledPdfBase64,
      message: filledFieldsCount > 0 ? 'PDF filled successfully with existing fields' : 'Text added to PDF at appropriate locations',
      fieldsFilled: filledFieldsCount,
      method: filledFieldsCount > 0 ? 'existing_fields' : 'text_overlay'
    });
    
  } catch (error) {
    console.error('PDF filling error:', error);
    return NextResponse.json({ 
      error: 'Failed to fill PDF',
      details: error.message 
    }, { status: 500 });
  }
} 
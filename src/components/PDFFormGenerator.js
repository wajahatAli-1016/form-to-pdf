'use client';

import { useState, useRef } from 'react';

export default function PDFFormGenerator() {
  const [currentStep, setCurrentStep] = useState('upload'); // upload, form, complete
  const [uploadedPdf, setUploadedPdf] = useState(null);
  const [pdfFields, setPdfFields] = useState([]);
  const [formData, setFormData] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [filledPdf, setFilledPdf] = useState(null);
  const [error, setError] = useState(null);
  const [apiTestResult, setApiTestResult] = useState(null);
  const [fillResult, setFillResult] = useState(null);
  const fileInputRef = useRef(null);

  const testAPI = async () => {
    try {
      const response = await fetch('/api/test');
      const result = await response.json();
      setApiTestResult(result);
      console.log('API Test Result:', result);
    } catch (error) {
      setApiTestResult({ error: error.message });
      console.error('API Test Error:', error);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file || file.type !== 'application/pdf') {
      setError('Please select a valid PDF file');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      console.log('Uploading PDF:', file.name, 'Size:', file.size);
      
      const formData = new FormData();
      formData.append('pdf', file);

      console.log('Sending request to /api/upload-pdf');
      const response = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData,
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json();
      console.log('API Response:', result);

      if (result.success) {
        setUploadedPdf(file);
        setPdfFields(result.fields);
        
        // Initialize form data with empty values
        const initialFormData = {};
        result.fields.forEach(field => {
          initialFormData[field.id] = '';
        });
        setFormData(initialFormData);
        
        console.log('Form fields set:', result.fields);
        console.log('Initial form data:', initialFormData);
        console.log('Current step before setting:', currentStep);
        
        setCurrentStep('form');
        console.log('Current step after setting:', 'form');
        
        // Force a re-render check
        setTimeout(() => {
          console.log('After timeout - Current step:', currentStep);
          console.log('After timeout - PDF fields:', pdfFields);
        }, 100);
      } else {
        setError(result.error || 'Failed to process PDF');
        console.error('API returned error:', result);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError(`Failed to upload PDF: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleInputChange = (fieldId, value) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleFormSubmit = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      // Convert uploaded PDF to base64 using FileReader for better performance
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result;
          // Extract base64 data from data URL
          const base64Data = result.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(uploadedPdf);
      });

      const pdfBase64 = `data:application/pdf;base64,${base64}`;

      console.log('Sending PDF data to fill-pdf API...');
      console.log('Form data being sent:', formData);
      console.log('PDF fields:', pdfFields);
      
      const response = await fetch('/api/fill-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originalPdf: pdfBase64,
          formData: formData,
          fields: pdfFields
        }),
      });

      console.log('Fill PDF response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Fill PDF API Error Response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json();
      console.log('Fill PDF result:', result);

      if (result.success) {
        setFilledPdf(result.filledPdf);
        setFillResult(result);
        setCurrentStep('complete');
        console.log('PDF filled successfully:', result.message);
        
        // Show detailed success message
        const successMessage = result.method === 'existing_fields' 
          ? `PDF filled successfully! ${result.fieldsFilled} existing form fields were filled.`
          : `PDF updated successfully! Your information has been added to the PDF at appropriate locations.`;
        
        console.log('Success details:', {
          method: result.method,
          fieldsFilled: result.fieldsFilled,
          message: successMessage
        });
      } else {
        setError(result.error || 'Failed to fill PDF');
        console.error('Fill PDF API returned error:', result);
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      setError(`Failed to generate filled PDF: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadFilledPdf = () => {
    if (filledPdf) {
      const link = document.createElement('a');
      link.href = filledPdf;
      link.download = `filled-${uploadedPdf.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const resetForm = () => {
    setCurrentStep('upload');
    setUploadedPdf(null);
    setPdfFields([]);
    setFormData({});
    setFilledPdf(null);
    setFillResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const renderUploadStep = () => (
    <div style={{
      maxWidth: '600px',
      margin: '0 auto',
      padding: '40px 20px',
      textAlign: 'center'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
        border: '2px dashed #e2e8f0'
      }}>
        <div style={{
          fontSize: '4rem',
          marginBottom: '20px'
        }}>
          📄
        </div>
        
        <h1 style={{
          fontSize: '2rem',
          fontWeight: '700',
          marginBottom: '15px',
          color: '#2d3748'
        }}>
          Upload Your PDF Form
        </h1>
        
        <p style={{
          fontSize: '1.1rem',
          color: '#4a5568',
          marginBottom: '30px',
          lineHeight: '1.6'
        }}>
          Upload a PDF form and our system will analyze it to detect form fields and create a digital form for you to fill out. We can detect existing form fields or analyze the PDF content for form patterns.
        </p>

        <div style={{
          border: '2px dashed #cbd5e0',
          borderRadius: '12px',
          padding: '40px',
          backgroundColor: '#f7fafc',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          marginBottom: '20px'
        }}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files[0];
          if (file && file.type === 'application/pdf') {
            fileInputRef.current.files = e.dataTransfer.files;
            handleFileUpload({ target: { files: e.dataTransfer.files } });
          }
        }}>
          <div style={{
            fontSize: '2rem',
            marginBottom: '15px'
          }}>
            📁
          </div>
          <p style={{
            fontSize: '1.1rem',
            color: '#4a5568',
            marginBottom: '10px'
          }}>
            Click to select or drag and drop your PDF here
          </p>
          <p style={{
            fontSize: '0.9rem',
            color: '#718096'
          }}>
            Supports PDF files only
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />

        {isProcessing && (
          <div style={{
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#ebf8ff',
            borderRadius: '8px',
            color: '#2b6cb0'
          }}>
            🔍 Processing PDF and detecting form fields...
          </div>
        )}

        {error && (
          <div style={{
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#fed7d7',
            borderRadius: '8px',
            color: '#c53030'
          }}>
            ❌ {error}
          </div>
        )}

        {/* Debug Information */}
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#f7fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0'
        }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#4a5568' }}>Debug Information:</h4>
          <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#718096' }}>
            • API Status: <span style={{ color: '#48bb78' }}>✓ Available</span>
          </p>
          <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#718096' }}>
            • PDF Processing: {isProcessing ? '⏳ Processing...' : 'Ready'}
          </p>
          <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#718096' }}>
            • Form Fields Detected: {pdfFields.length}
          </p>
          <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#718096' }}>
            • Current Step: {currentStep}
          </p>
          
          <button
            onClick={testAPI}
            style={{
              marginTop: '10px',
              padding: '8px 16px',
              backgroundColor: '#4299e1',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '0.9rem',
              cursor: 'pointer'
            }}
          >
            Test API Connection
          </button>
          
          {apiTestResult && (
            <div style={{
              marginTop: '10px',
              padding: '8px',
              backgroundColor: apiTestResult.success ? '#f0fff4' : '#fed7d7',
              borderRadius: '4px',
              fontSize: '0.8rem'
            }}>
              <strong>API Test Result:</strong> {JSON.stringify(apiTestResult, null, 2)}
            </div>
          )}
          
          {/* Additional Debug Info */}
          <div style={{
            marginTop: '10px',
            padding: '8px',
            backgroundColor: '#fff5f5',
            borderRadius: '4px',
            fontSize: '0.8rem',
            border: '1px solid #fed7d7'
          }}>
            <strong>Current State Debug:</strong><br/>
            Step: {currentStep}<br/>
            Fields Count: {pdfFields.length}<br/>
            Fields: {pdfFields.length > 0 ? pdfFields.map(f => f.label).join(', ') : 'None'}<br/>
            Form Data Keys: {Object.keys(formData).join(', ')}
          </div>
        </div>
      </div>
    </div>
  );

  const renderFormStep = () => (
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
      padding: '40px 20px'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          textAlign: 'center',
          marginBottom: '30px'
        }}>
          <h1 style={{
            fontSize: '2rem',
            fontWeight: '700',
            marginBottom: '10px',
            color: '#2d3748'
          }}>
            Fill Out Your Form
          </h1>
          <p style={{
            fontSize: '1.1rem',
            color: '#4a5568'
          }}>
            We detected {pdfFields.length} form fields in your PDF. Please fill them out below.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gap: '20px',
          marginBottom: '30px'
        }}>
          {pdfFields.map((field) => (
            <div key={field.id} style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <label style={{
                fontSize: '1rem',
                fontWeight: '600',
                color: '#2d3748'
              }}>
                {field.label} {field.required && <span style={{ color: '#e53e3e' }}>*</span>}
              </label>
              
              {field.type === 'textarea' ? (
                <textarea
                  value={formData[field.id] || ''}
                  onChange={(e) => handleInputChange(field.id, e.target.value)}
                  placeholder={field.placeholder}
                  required={field.required}
                  rows={4}
                  style={{
                    padding: '12px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    transition: 'border-color 0.3s ease'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#4299e1'}
                  onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                />
              ) : field.type === 'radio' ? (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  {field.options && field.options.map((option, optionIndex) => (
                    <label key={optionIndex} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      transition: 'background-color 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#f7fafc'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}>
                      <input
                        type="radio"
                        name={field.id}
                        value={option.value}
                        checked={formData[field.id] === option.value}
                        onChange={(e) => handleInputChange(field.id, e.target.value)}
                        required={field.required}
                        style={{
                          width: '16px',
                          height: '16px',
                          cursor: 'pointer'
                        }}
                      />
                      <span style={{
                        fontSize: '1rem',
                        color: '#2d3748'
                      }}>
                        {option.label}
                      </span>
                    </label>
                  ))}
                </div>
              ) : field.type === 'select' ? (
                <select
                  value={formData[field.id] || ''}
                  onChange={(e) => handleInputChange(field.id, e.target.value)}
                  required={field.required}
                  style={{
                    padding: '12px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select an option</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              ) : (
                <input
                  type={field.type}
                  value={formData[field.id] || ''}
                  onChange={(e) => handleInputChange(field.id, e.target.value)}
                  placeholder={field.placeholder}
                  required={field.required}
                  style={{
                    padding: '12px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.3s ease'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#4299e1'}
                  onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                />
              )}
            </div>
          ))}
        </div>

        <div style={{
          display: 'flex',
          gap: '15px',
          justifyContent: 'center'
        }}>
          <button
            onClick={resetForm}
            style={{
              padding: '12px 24px',
              backgroundColor: '#718096',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background-color 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#4a5568'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#718096'}
          >
            ← Upload Different PDF
          </button>
          
          <button
            onClick={handleFormSubmit}
            disabled={isGenerating}
            style={{
              padding: '12px 24px',
              backgroundColor: isGenerating ? '#a0aec0' : '#4299e1',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: '600',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.3s ease'
            }}
            onMouseEnter={(e) => {
              if (!isGenerating) e.target.style.backgroundColor = '#3182ce';
            }}
            onMouseLeave={(e) => {
              if (!isGenerating) e.target.style.backgroundColor = '#4299e1';
            }}
          >
            {isGenerating ? '⏳ Generating PDF...' : '📄 Generate Filled PDF'}
          </button>
        </div>

        {error && (
          <div style={{
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#fed7d7',
            borderRadius: '8px',
            color: '#c53030',
            textAlign: 'center'
          }}>
            ❌ {error}
          </div>
        )}
      </div>
    </div>
  );

  const renderCompleteStep = () => (
    <div style={{
      maxWidth: '600px',
      margin: '0 auto',
      padding: '40px 20px',
      textAlign: 'center'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          fontSize: '4rem',
          marginBottom: '20px'
        }}>
          ✅
        </div>
        
        <h1 style={{
          fontSize: '2rem',
          fontWeight: '700',
          marginBottom: '15px',
          color: '#2d3748'
        }}>
          PDF Generated Successfully!
        </h1>
        
        <p style={{
          fontSize: '1.1rem',
          color: '#4a5568',
          marginBottom: '30px',
          lineHeight: '1.6'
        }}>
          {fillResult?.method === 'existing_fields' 
            ? `Your PDF has been filled with the provided information. ${fillResult.fieldsFilled} form fields were successfully filled.`
            : `Your information has been added to the PDF at appropriate locations. The PDF has been updated with your data.`
          }
        </p>

        {fillResult && (
          <div style={{
            marginBottom: '30px',
            padding: '15px',
            backgroundColor: '#f0fff4',
            borderRadius: '8px',
            border: '1px solid #9ae6b4'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#22543d' }}>Processing Details:</h3>
            <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#22543d' }}>
              • Method: {fillResult.method === 'existing_fields' ? 'Existing Form Fields' : 'Text Overlay'}
            </p>
            <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#22543d' }}>
              • Fields Processed: {fillResult.fieldsFilled || Object.keys(formData).length}
            </p>
            <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#22543d' }}>
              • Status: {fillResult.message}
            </p>
          </div>
        )}

        <div style={{
          display: 'flex',
          gap: '15px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={downloadFilledPdf}
            style={{
              padding: '15px 30px',
              backgroundColor: '#48bb78',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1.1rem',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background-color 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#38a169'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#48bb78'}
          >
            📥 Download Filled PDF
          </button>
          
          <button
            onClick={resetForm}
            style={{
              padding: '15px 30px',
              backgroundColor: '#718096',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1.1rem',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background-color 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#4a5568'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#718096'}
          >
            🔄 Process Another PDF
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f7fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {currentStep === 'upload' && renderUploadStep()}
      {currentStep === 'form' && renderFormStep()}
      {currentStep === 'complete' && renderCompleteStep()}
    </div>
  );
} 
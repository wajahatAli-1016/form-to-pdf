'use client';

import { useState, useEffect } from 'react';

export default function TypeformWithPDF() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isFormCompleted, setIsFormCompleted] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    fathersName: '',
    mothersName: '',
    gender: '',
    nationality: 'Pakistani',
    dob: '',
    province: '',
    district: '',
    cnic: '',
    address: '',
    landline: '',
    mobile: '',
    email: ''
  });

  const questions = [
    { id: 'name', label: 'Full Name (as per CNIC/Passport)', type: 'text', placeholder: 'Enter your complete name', icon: '👤' },
    { id: 'fathersName', label: 'Father\'s/Guardian\'s Name', type: 'text', placeholder: 'Enter father\'s or guardian\'s full name', icon: '👨' },
    { id: 'mothersName', label: 'Mother\'s Name', type: 'text', placeholder: 'Enter mother\'s full name', icon: '👩' },
    { id: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female'], placeholder: 'Select your gender', icon: '⚧' },
    { id: 'nationality', label: 'Nationality', type: 'text', placeholder: 'Enter your nationality', icon: '🏳️' },
    { id: 'dob', label: 'Date of Birth', type: 'date', placeholder: 'Select your date of birth', icon: '🎂' },
    { id: 'province', label: 'Province of Domicile', type: 'text', placeholder: 'Enter your province', icon: '🏛️' },
    { id: 'district', label: 'District of Domicile', type: 'text', placeholder: 'Enter your district', icon: '🏘️' },
    { id: 'cnic', label: 'CNIC/B-Form Number', type: 'text', placeholder: 'Enter your CNIC (e.g., 12345-1234567-1)', icon: '🆔' },
    { id: 'address', label: 'Mailing Address (Residential)', type: 'textarea', placeholder: 'Enter your complete residential address', icon: '🏠' },
    { id: 'landline', label: 'Landline Phone Number', type: 'tel', placeholder: 'Enter landline number (optional)', icon: '📞' },
    { id: 'mobile', label: 'Mobile Phone Number', type: 'tel', placeholder: 'Enter your mobile number', icon: '📱' },
    { id: 'email', label: 'Email Address', type: 'email', placeholder: 'Enter your email address', icon: '📧' }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsFormCompleted(true);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = () => {
    setIsFormCompleted(true);
  };

  const generatePDF = async () => {
    setIsGeneratingPDF(true);
    try {
             // Prepare data for PDF generation
       const dataToSend = {
         'Full Name': formData.name,
         'Father\'s Name': formData.fathersName,
         'Mother\'s Name': formData.mothersName,
         'Gender': formData.gender,
         'Nationality': formData.nationality,
         'Date of Birth': formData.dob,
         'Province': formData.province,
         'District': formData.district,
         'CNIC Number': formData.cnic,
         'Address': formData.address,
         'Landline': formData.landline,
         'Mobile Phone': formData.mobile,
         'Email Address': formData.email,
         'Submission Date': new Date().toLocaleDateString(),
         'Submission Time': new Date().toLocaleTimeString()
       };

      console.log('Generating PDF with data:', dataToSend);

      // Call our API to generate PDF
      const response = await fetch('/api/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          form_response: {
            answers: Object.entries(dataToSend).map(([question, answer], index) => ({
              field: { ref: `field_${index}` },
              type: 'text',
              text: answer
            })),
            definition: {
              fields: Object.keys(dataToSend).map((question, index) => ({
                ref: `field_${index}`,
                title: question
              }))
            }
          }
        }),
      });

      const result = await response.json();
      
      if (result.success && result.pdf) {
        // Create download link for PDF
        const link = document.createElement('a');
        link.href = result.pdf;
        link.download = `user-form-${Date.now()}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Show success message
        const successMessage = document.createElement('div');
        successMessage.innerHTML = `
          <div style="
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #28a745, #20c997);
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            box-shadow: 0 8px 25px rgba(40, 167, 69, 0.3);
            z-index: 1000;
            font-weight: 500;
            animation: slideIn 0.5s ease-out;
          ">
            ✅ PDF generated successfully! Check your downloads folder.
          </div>
        `;
        document.body.appendChild(successMessage);
        setTimeout(() => {
          document.body.removeChild(successMessage);
        }, 4000);
      } else {
        console.error('PDF generation failed:', result.error);
        alert('Failed to generate PDF. Please try again.');
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('An error occurred while generating the PDF.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

     const resetForm = () => {
     setFormData({
       name: '',
       fathersName: '',
       mothersName: '',
       gender: '',
       nationality: 'Pakistani',
       dob: '',
       province: '',
       district: '',
       cnic: '',
       address: '',
       landline: '',
       mobile: '',
       email: ''
     });
    setCurrentStep(0);
    setIsFormCompleted(false);
    setShowPreview(false);
  };

  const currentQuestion = questions[currentStep];
  const isLastStep = currentStep === questions.length - 1;
  const canProceed = formData[currentQuestion.id] && formData[currentQuestion.id].trim() !== '';

     // PDF Preview Data
   const pdfPreviewData = {
     'Full Name': formData.name,
     'Father\'s Name': formData.fathersName,
     'Mother\'s Name': formData.mothersName,
     'Gender': formData.gender,
     'Nationality': formData.nationality,
     'Date of Birth': formData.dob,
     'Province': formData.province,
     'District': formData.district,
     'CNIC Number': formData.cnic,
     'Address': formData.address,
     'Landline': formData.landline,
     'Mobile Phone': formData.mobile,
     'Email Address': formData.email,
     'Submission Date': new Date().toLocaleDateString(),
     'Submission Time': new Date().toLocaleTimeString()
   };

  return (
    <div style={{ 
      maxWidth: '900px', 
      margin: '0 auto', 
      padding: '20px',
      minHeight: '100vh',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Add CSS for animations */}
      <style jsx>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        .form-container {
          animation: fadeIn 0.6s ease-out;
        }
        .question-card {
          transition: all 0.3s ease;
        }
        .question-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
        }
        .input-field {
          transition: all 0.3s ease;
        }
        .input-field:focus {
          transform: scale(1.02);
        }
        .progress-bar {
          transition: width 0.8s ease;
        }
        .button-hover {
          transition: all 0.3s ease;
        }
        .button-hover:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
        }
      `}</style>

      {!isFormCompleted ? (
        <div className="form-container">
                     {/* Header */}
           <div style={{
             textAlign: 'center',
             marginBottom: '40px',
             color: 'white'
           }}>
             <h1 style={{
               fontSize: '2.2rem',
               fontWeight: '700',
               marginBottom: '8px',
               textShadow: '0 2px 10px rgba(0,0,0,0.3)',
               letterSpacing: '0.5px'
             }}>
               ADMISSION APPLICATION FORM
             </h1>
             <p style={{
               fontSize: '1rem',
               opacity: '0.9',
               margin: '0 0 5px 0',
               fontWeight: '500'
             }}>
               Imran Idrees Institute of Rehabilitation Sciences
             </p>
             <p style={{
               fontSize: '0.9rem',
               opacity: '0.8',
               margin: '0',
               fontStyle: 'italic'
             }}>
               Academic Year 2024-2025
             </p>
           </div>

          {/* Progress Bar */}
          <div style={{ 
            marginBottom: '40px',
            backgroundColor: 'rgba(255,255,255,0.2)',
            borderRadius: '15px',
            overflow: 'hidden',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div className="progress-bar" style={{
              width: `${((currentStep + 1) / questions.length) * 100}%`,
              height: '12px',
              background: 'linear-gradient(90deg, #4facfe 0%, #00f2fe 100%)',
              borderRadius: '15px',
              boxShadow: '0 4px 15px rgba(79, 172, 254, 0.4)'
            }}></div>
          </div>

          {/* Question Counter */}
          <div style={{ 
            textAlign: 'center', 
            marginBottom: '30px',
            color: 'white',
            fontSize: '1.1rem',
            fontWeight: '500'
          }}>
            <span style={{
              background: 'rgba(255,255,255,0.2)',
              padding: '8px 16px',
              borderRadius: '20px',
              backdropFilter: 'blur(10px)'
            }}>
              Question {currentStep + 1} of {questions.length}
            </span>
          </div>

                     {/* Question Card */}
           <div className="question-card" style={{
             backgroundColor: 'rgba(255,255,255,0.98)',
             borderRadius: '12px',
             padding: '35px',
             boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
             border: '1px solid rgba(255,255,255,0.3)',
             backdropFilter: 'blur(20px)'
           }}>
             <div style={{
               display: 'flex',
               alignItems: 'center',
               marginBottom: '25px'
             }}>
               <div style={{
                 fontSize: '2rem',
                 marginRight: '15px',
                 opacity: '0.8'
               }}>
                 {currentQuestion.icon}
               </div>
               <h2 style={{
                 color: '#1a202c',
                 fontSize: '1.5rem',
                 fontWeight: '600',
                 margin: '0',
                 letterSpacing: '0.3px'
               }}>
                 {currentQuestion.label}
               </h2>
             </div>

                         {currentQuestion.type === 'select' ? (
               <select
                 value={formData[currentQuestion.id]}
                 onChange={(e) => handleInputChange(currentQuestion.id, e.target.value)}
                 className="input-field"
                 style={{
                   width: '100%',
                   padding: '16px 18px',
                   fontSize: '1rem',
                   border: '1px solid #d1d5db',
                   borderRadius: '8px',
                   outline: 'none',
                   backgroundColor: '#ffffff',
                   transition: 'all 0.3s ease',
                   cursor: 'pointer',
                   fontFamily: 'inherit'
                 }}
                 onFocus={(e) => {
                   e.target.style.borderColor = '#4facfe';
                   e.target.style.backgroundColor = 'white';
                   e.target.style.boxShadow = '0 0 0 3px rgba(79, 172, 254, 0.1)';
                 }}
                 onBlur={(e) => {
                   e.target.style.borderColor = '#e2e8f0';
                   e.target.style.backgroundColor = '#f8fafc';
                   e.target.style.boxShadow = 'none';
                 }}
               >
                 <option value="">{currentQuestion.placeholder}</option>
                 {currentQuestion.options.map((option) => (
                   <option key={option} value={option}>{option}</option>
                 ))}
               </select>
             ) : currentQuestion.type === 'textarea' ? (
               <textarea
                 value={formData[currentQuestion.id]}
                 onChange={(e) => handleInputChange(currentQuestion.id, e.target.value)}
                 placeholder={currentQuestion.placeholder}
                 className="input-field"
                 rows={4}
                 style={{
                   width: '100%',
                   padding: '16px 18px',
                   fontSize: '1rem',
                   border: '1px solid #d1d5db',
                   borderRadius: '8px',
                   outline: 'none',
                   backgroundColor: '#ffffff',
                   transition: 'all 0.3s ease',
                   resize: 'vertical',
                   fontFamily: 'inherit'
                 }}
                 onFocus={(e) => {
                   e.target.style.borderColor = '#4facfe';
                   e.target.style.backgroundColor = 'white';
                   e.target.style.boxShadow = '0 0 0 3px rgba(79, 172, 254, 0.1)';
                 }}
                 onBlur={(e) => {
                   e.target.style.borderColor = '#e2e8f0';
                   e.target.style.backgroundColor = '#f8fafc';
                   e.target.style.boxShadow = 'none';
                 }}
               />
             ) : (
               <input
                 type={currentQuestion.type}
                 value={formData[currentQuestion.id]}
                 onChange={(e) => handleInputChange(currentQuestion.id, e.target.value)}
                 placeholder={currentQuestion.placeholder}
                 className="input-field"
                 style={{
                   width: '100%',
                   padding: '16px 18px',
                   fontSize: '1rem',
                   border: '1px solid #d1d5db',
                   borderRadius: '8px',
                   outline: 'none',
                   backgroundColor: '#ffffff',
                   transition: 'all 0.3s ease'
                 }}
                 onFocus={(e) => {
                   e.target.style.borderColor = '#4facfe';
                   e.target.style.backgroundColor = 'white';
                   e.target.style.boxShadow = '0 0 0 3px rgba(79, 172, 254, 0.1)';
                 }}
                 onBlur={(e) => {
                   e.target.style.borderColor = '#e2e8f0';
                   e.target.style.backgroundColor = '#f8fafc';
                   e.target.style.boxShadow = 'none';
                 }}
               />
             )}

            {/* Navigation Buttons */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '30px',
              gap: '15px'
            }}>
              <button
                onClick={handlePrevious}
                disabled={currentStep === 0}
                className="button-hover"
                style={{
                  padding: '12px 24px',
                  backgroundColor: currentStep === 0 ? '#e5e7eb' : '#6b7280',
                  color: currentStep === 0 ? '#9ca3af' : 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                  fontFamily: 'inherit'
                }}
              >
                ← Previous
              </button>

              <button
                onClick={isLastStep ? handleSubmit : handleNext}
                disabled={!canProceed}
                className="button-hover"
                style={{
                  padding: '12px 24px',
                  backgroundColor: !canProceed ? '#e5e7eb' : '#2563eb',
                  color: !canProceed ? '#9ca3af' : 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: !canProceed ? 'not-allowed' : 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                  fontFamily: 'inherit'
                }}
              >
                {isLastStep ? 'Submit Application' : 'Next →'}
              </button>
            </div>
          </div>

          {/* Instructions */}
          <div style={{
            marginTop: '25px',
            padding: '16px 20px',
            backgroundColor: 'rgba(255,255,255,0.08)',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.15)',
            backdropFilter: 'blur(10px)',
            color: 'white',
            textAlign: 'center'
          }}>
            <p style={{ 
              margin: '0', 
              fontSize: '0.9rem', 
              opacity: '0.85',
              fontWeight: '400',
              lineHeight: '1.4'
            }}>
              Please provide accurate information as per your official documents. You can navigate between questions using the Previous and Next buttons.
            </p>
          </div>
        </div>
      ) : (
        /* Form Completion Section */
        <div className="form-container">
          <div style={{
            backgroundColor: 'rgba(255,255,255,0.95)',
            borderRadius: '20px',
            padding: '40px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            backdropFilter: 'blur(20px)',
            textAlign: 'center',
            marginBottom: '30px'
          }}>
            <div style={{
              width: '100px',
              height: '100px',
              background: 'linear-gradient(135deg, #28a745, #20c997)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 25px',
              fontSize: '3rem',
              color: 'white',
              boxShadow: '0 10px 30px rgba(40, 167, 69, 0.3)',
              animation: 'pulse 2s infinite'
            }}>
              ✅
            </div>

            <h2 style={{
              color: '#28a745',
              marginBottom: '15px',
              fontSize: '2.2rem',
              fontWeight: '700'
            }}>
              Form Completed Successfully!
            </h2>

            <p style={{
              color: '#4a5568',
              marginBottom: '35px',
              fontSize: '1.2rem',
              lineHeight: '1.6'
            }}>
              Your information has been captured. Preview your PDF below and then generate it.
            </p>

            <div style={{
              display: 'flex',
              gap: '15px',
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}>
              <button
                onClick={() => setShowPreview(!showPreview)}
                className="button-hover"
                style={{
                  padding: '15px 25px',
                  background: showPreview ? 'linear-gradient(135deg, #6c757d, #495057)' : 'linear-gradient(135deg, #17a2b8, #138496)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: '600',
                  boxShadow: '0 8px 25px rgba(23, 162, 184, 0.3)'
                }}
              >
                {showPreview ? '👁️ Hide Preview' : '👁️ Show PDF Preview'}
              </button>

              <button
                onClick={generatePDF}
                disabled={isGeneratingPDF}
                className="button-hover"
                style={{
                  padding: '18px 35px',
                  background: isGeneratingPDF ? 'linear-gradient(135deg, #6c757d, #495057)' : 'linear-gradient(135deg, #4facfe, #00f2fe)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: isGeneratingPDF ? 'not-allowed' : 'pointer',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  boxShadow: isGeneratingPDF ? 'none' : '0 8px 25px rgba(79, 172, 254, 0.3)'
                }}
              >
                {isGeneratingPDF ? '⏳ Generating PDF...' : '📄 Generate PDF'}
              </button>

              <button
                onClick={resetForm}
                className="button-hover"
                style={{
                  padding: '15px 25px',
                  background: 'linear-gradient(135deg, #6c757d, #495057)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: '600',
                  boxShadow: '0 8px 25px rgba(108, 117, 125, 0.3)'
                }}
              >
                🔄 Fill New Form
              </button>
            </div>
          </div>

         {/* PDF Content Preview */}
         <div style={{
                   backgroundColor: '#f8fafc',
                   borderRadius: '15px',
                   padding: '0',
                   border: '1px solid #e2e8f0',
                   fontFamily: 'Arial, sans-serif',
                   fontSize: '1rem',
                   lineHeight: '1.6',
                   color: '#2d3748',
                   boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.05)',
                   overflow: 'hidden'
                 }}>
                                    {/* PDF Content */}
                 <div style={{ padding: '20px' }}>
                   {/* Part 1: Personal Information */}
                   <div style={{ marginBottom: '25px' }}>
                     <h3 style={{
                       fontSize: '1.1rem',
                       fontWeight: 'bold',
                       margin: '0 0 15px 0',
                       color: '#2d3748',
                       borderBottom: '1px solid #e2e8f0',
                       paddingBottom: '5px'
                     }}>
                       Part 1 – Personal Information
                     </h3>
                     
                     <div style={{
                       display: 'flex',
                       flexDirection: 'column',
                       gap: '15px'
                     }}>
                       {Object.entries({
                         '1. Name of the Applicant:': formData.name,
                         '2. Father\'s/Guardian Name:': formData.fathersName,
                         '3. Mother\'s Name:': formData.mothersName,
                         '4. Gender:': formData.gender,
                         '5. Nationality:': formData.nationality,
                         '6. Date of Birth:': formData.dob,
                         '7. Province of Domicile:': formData.province,
                         '8. District of Domicile:': formData.district,
                         '9. CNIC/B-Form No.:': formData.cnic,
                         '10. Mailing Address (Res.) in Pakistan only:': formData.address,
                         '11. Tel (Landline):': formData.landline,
                         '12. Cell:': formData.mobile,
                         '13. E-mail:': formData.email
                       }).map(([label, value]) => (
                         <div key={label} style={{
                           display: 'flex',
                           alignItems: 'flex-start',
                           gap: '10px'
                         }}>
                           <div style={{
                             fontWeight: 'bold',
                             fontSize: '0.9rem',
                             color: '#4a5568',
                             minWidth: '200px',
                             flexShrink: 0
                           }}>
                             {label}
                           </div>
                           <div style={{
                             backgroundColor: '#f1f5f9',
                             border: '1px solid #e2e8f0',
                             borderRadius: '4px',
                             padding: '8px 12px',
                             fontSize: '0.9rem',
                             minHeight: '20px',
                             flex: 1,
                             boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)'
                           }}>
                             {value || '_________________'}
                           </div>
                         </div>
                       ))}
                     </div>
                   </div>

                   {/* Footer */}
                   <div style={{
                     display: 'flex',
                     justifyContent: 'space-between',
                     marginTop: '30px',
                     paddingTop: '20px',
                     borderTop: '2px solid #e2e8f0',
                     fontSize: '0.9rem'
                   }}>
                     <div>
                       <strong>Dated:</strong> _________________
                     </div>
                     <div>
                       <strong>Signature of Applicant:</strong> _________________
                     </div>
                   </div>
                 </div>
                 </div>



                 {/* PDF Content Preview */}
                 <div style={{
                   backgroundColor: '#f8fafc',
                   borderRadius: '15px',
                   padding: '0',
                   border: '1px solid #e2e8f0',
                   fontFamily: 'Arial, sans-serif',
                   fontSize: '1rem',
                   lineHeight: '1.6',
                   color: '#2d3748',
                   boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.05)',
                   overflow: 'hidden'
                 }}>
                  
                   {/* PDF Content */}
                   <div style={{ padding: '30px' }}>
                     <div style={{
                       textAlign: 'center',
                       marginBottom: '25px',
                       paddingBottom: '15px',
                       borderBottom: '2px solid #e2e8f0'
                     }}>
                       <h2 style={{
                         fontSize: '1.4rem',
                         fontWeight: 'bold',
                         margin: '0 0 8px 0',
                         color: '#2d3748'
                       }}>
                         Application Form
                       </h2>
                       
                     </div>

                     {/* Part 1: Personal Information */}
                     <div style={{ marginBottom: '25px' }}>
                       <h3 style={{
                         fontSize: '1.1rem',
                         fontWeight: 'bold',
                         margin: '0 0 15px 0',
                         color: '#2d3748',
                         borderBottom: '1px solid #e2e8f0',
                         paddingBottom: '5px'
                       }}>
                         Part 1 – Personal Information
                       </h3>
                       
                       <div style={{
                         display: 'grid',
                         gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                         gap: '15px'
                       }}>
                         {Object.entries({
                           'Full Name': formData.name,
                           'Father\'s Name': formData.fathersName,
                           'Mother\'s Name': formData.mothersName,
                           'Gender': formData.gender,
                           'Nationality': formData.nationality,
                           'Date of Birth': formData.dob,
                           'Province': formData.province,
                           'District': formData.district,
                           'CNIC Number': formData.cnic,
                           'Address': formData.address,
                           'Landline': formData.landline,
                           'Mobile Phone': formData.mobile,
                           'Email Address': formData.email
                         }).map(([label, value]) => (
                           <div key={label} style={{
                             display: 'flex',
                             flexDirection: 'column',
                             gap: '5px'
                           }}>
                             <div style={{
                               fontWeight: 'bold',
                               fontSize: '0.9rem',
                               color: '#4a5568'
                             }}>
                               {label}:
                             </div>
                             
                           </div>
                         ))}
                       </div>
                     </div>

                     {/* Footer */}
                     <div style={{
                       display: 'flex',
                       justifyContent: 'space-between',
                       marginTop: '30px',
                       paddingTop: '20px',
                       borderTop: '2px solid #e2e8f0',
                       fontSize: '0.9rem'
                     }}>
                       <div>
                         <strong>Dated:</strong> _________________
                       </div>
                       <div>
                         <strong>Signature of Applicant:</strong> _________________
                       </div>
                     </div>
                   </div>
                 </div>
             

          {/* Summary of Data */}
          <div style={{
            backgroundColor: 'rgba(255,255,255,0.95)',
            borderRadius: '20px',
            padding: '35px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            backdropFilter: 'blur(20px)'
          }}>
            <h4 style={{ 
              color: '#2d3748', 
              marginBottom: '25px',
              fontSize: '1.5rem',
              fontWeight: '700',
              textAlign: 'center'
            }}>
              📋 Your Information Summary
            </h4>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
              gap: '15px'
            }}>
                             {Object.entries({
                 'Full Name': formData.name,
                 'Father\'s Name': formData.fathersName,
                 'Mother\'s Name': formData.mothersName,
                 'Gender': formData.gender,
                 'Nationality': formData.nationality,
                 'Date of Birth': formData.dob,
                 'Province': formData.province,
                 'District': formData.district,
                 'CNIC Number': formData.cnic,
                 'Address': formData.address,
                 'Landline': formData.landline,
                 'Mobile Phone': formData.mobile,
                 'Email Address': formData.email
               }).map(([label, value]) => (
                <div key={label} style={{ 
                  padding: '15px 20px',
                  background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  border: '1px solid #e2e8f0',
                  transition: 'all 0.3s ease',
                  cursor: 'default'
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 25px rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }}
                >
                  <strong style={{ color: '#4a5568', display: 'block', marginBottom: '5px' }}>{label}:</strong> 
                  <span style={{ color: '#2d3748' }}>{value || 'Not provided'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 
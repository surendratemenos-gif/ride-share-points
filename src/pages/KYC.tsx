import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Upload, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  ArrowLeft,
  FileText,
  CreditCard,
  Car as CarIcon,
  Send,
  Smartphone
} from 'lucide-react';
import { 
  InputOTP, 
  InputOTPGroup, 
  InputOTPSlot 
} from '@/components/ui/input-otp';
import { Link } from 'react-router-dom';

interface KYCDocument {
  id: string;
  document_type: 'aadhar' | 'driving_license' | 'vehicle_rc';
  document_url: string;
  document_number: string;
  status: 'pending' | 'approved' | 'rejected';
  uploaded_at: string;
}

export default function KYC() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [documents, setDocuments] = useState<KYCDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [otpVerification, setOtpVerification] = useState<{
    isVerifying: boolean;
    registeredMobile: string;
    aadhar: string;
    otp: string;
    step: 'aadhar' | 'otp' | 'verified';
    docType: string;
  }>({
    isVerifying: false,
    registeredMobile: '',
    aadhar: '',
    otp: '',
    step: 'aadhar',
    docType: ''
  });

  const documentTypes = [
    { 
      key: 'aadhar', 
      label: 'Aadhar Card', 
      icon: CreditCard, 
      description: 'Government-issued identity proof' 
    },
    { 
      key: 'driving_license', 
      label: 'Driving License', 
      icon: FileText, 
      description: 'Valid driving license' 
    },
    { 
      key: 'vehicle_rc', 
      label: 'Vehicle RC', 
      icon: CarIcon, 
      description: 'Vehicle registration certificate' 
    }
  ];

  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
  }, [user]);

  const fetchDocuments = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('kyc_documents')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast({
        title: "Error",
        description: "Failed to load documents. Please refresh the page.",
        variant: "destructive",
      });
    }
  };

  const handleFileUpload = async (
    file: File, 
    documentType: string, 
    documentNumber: string
  ) => {
    if (!user || !file) return;

    // Validate file size (50MB limit)
    const maxSize = 50 * 1024 * 1024; // 50MB in bytes
    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: "Please select a file smaller than 50MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadingDoc(documentType);
    
    try {
      // Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${documentType}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('kyc-documents')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('kyc-documents')
        .getPublicUrl(fileName);

      // Save document record to database
      const { error: dbError } = await supabase
        .from('kyc_documents')
        .upsert({
          user_id: user.id,
          document_type: documentType as any,
          document_url: publicUrl,
          document_number: documentNumber,
          status: 'pending'
        });

      if (dbError) throw dbError;

      toast({
        title: "Success",
        description: `${documentTypes.find(d => d.key === documentType)?.label} uploaded successfully!`,
      });

      fetchDocuments();
    } catch (error) {
      console.error('Error uploading document:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingDoc(null);
    }
  };

  const startOTPVerification = (docType: string) => {
    setOtpVerification({
      isVerifying: true,
      registeredMobile: '',
      aadhar: '',
      otp: '',
      step: 'aadhar',
      docType
    });
  };

  const sendOTP = async () => {
    // Mock Aadhar API to get registered mobile number
    if (otpVerification.aadhar.length === 12) {
      // Mock response - in real implementation, this would call UIDAI API
      const mockRegisteredMobile = '9876543210'; // This would come from UIDAI API
      
      setTimeout(() => {
        setOtpVerification(prev => ({ 
          ...prev, 
          registeredMobile: mockRegisteredMobile,
          step: 'otp' 
        }));
        toast({
          title: "OTP Sent",
          description: `OTP sent to ${mockRegisteredMobile.replace(/(\d{6})(\d{4})/, '******$2')}`,
        });
      }, 1000);
    }
  };

  const verifyOTP = async () => {
    // Mock OTP verification - in real implementation, this would validate with Aadhar API
    if (otpVerification.otp === '123456') {
      setOtpVerification(prev => ({ ...prev, step: 'verified' }));
      toast({
        title: "Verification Successful",
        description: "Aadhar details verified successfully!",
      });
      
      // Auto-populate document number and mark as pre-verified
      setTimeout(() => {
        setOtpVerification({
          isVerifying: false,
          registeredMobile: '',
          aadhar: '',
          otp: '',
          step: 'aadhar',
          docType: ''
        });
      }, 2000);
    } else {
      toast({
        title: "Invalid OTP",
        description: "Please enter the correct OTP",
        variant: "destructive",
      });
    }
  };

  const cancelOTPVerification = () => {
    setOtpVerification({
      isVerifying: false,
      registeredMobile: '',
      aadhar: '',
      otp: '',
      step: 'aadhar',
      docType: ''
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">Not Uploaded</Badge>;
    }
  };

  const DocumentUploadCard = ({ docType }: { docType: typeof documentTypes[0] }) => {
    const [file, setFile] = useState<File | null>(null);
    const [documentNumbers, setDocumentNumbers] = useState('');
    const existingDoc = documents.find(d => d.document_type === docType.key);
    const isUploading = uploadingDoc === docType.key;
    const isOTPVerifying = otpVerification.isVerifying && otpVerification.docType === docType.key;

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedNumbers = documentNumbers.trim();
      if (file && trimmedNumbers) {
        handleFileUpload(file, docType.key, trimmedNumbers);
        setFile(null);
        setDocumentNumbers('');
      }
    };

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <docType.icon className="w-5 h-5 mr-2" />
            {docType.label}
            {existingDoc && <div className="ml-auto">{getStatusBadge(existingDoc.status)}</div>}
          </CardTitle>
          <CardDescription>{docType.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {existingDoc ? (
            <div className="space-y-2">
              <p className="text-sm"><strong>Document Number:</strong> {existingDoc.document_number}</p>
              <p className="text-sm text-muted-foreground">
                Uploaded on {new Date(existingDoc.uploaded_at).toLocaleDateString()}
              </p>
              {existingDoc.status === 'rejected' && (
                <p className="text-sm text-red-600">
                  Document was rejected. Please upload a new one.
                </p>
              )}
            </div>
          ) : isOTPVerifying ? (
            <div className="space-y-4">
              {otpVerification.step === 'aadhar' && (
                <>
                  <div>
                    <Label htmlFor="aadhar">Aadhar Number</Label>
                    <Input
                      id="aadhar"
                      type="text"
                      placeholder="Enter 12-digit Aadhar number"
                      value={otpVerification.aadhar}
                      onChange={(e) => setOtpVerification(prev => ({ ...prev, aadhar: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
                      maxLength={12}
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      onClick={sendOTP}
                      disabled={otpVerification.aadhar.length !== 12}
                      className="flex-1"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send OTP
                    </Button>
                    <Button variant="outline" onClick={cancelOTPVerification}>
                      Cancel
                    </Button>
                  </div>
                </>
              )}
              
              {otpVerification.step === 'otp' && (
                <>
                  <div className="text-center space-y-4">
                    <div>
                      <Smartphone className="w-8 h-8 mx-auto text-primary mb-2" />
                      <p className="text-sm font-medium">Enter OTP</p>
                      <p className="text-xs text-muted-foreground">
                        Sent to {otpVerification.registeredMobile.replace(/(\d{6})(\d{4})/, '******$2')}
                      </p>
                    </div>
                    
                    <div className="flex justify-center">
                      <InputOTP
                        maxLength={6}
                        value={otpVerification.otp}
                        onChange={(value) => setOtpVerification(prev => ({ ...prev, otp: value }))}
                      >
                        <InputOTPGroup>
                          <InputOTPSlot index={0} />
                          <InputOTPSlot index={1} />
                          <InputOTPSlot index={2} />
                          <InputOTPSlot index={3} />
                          <InputOTPSlot index={4} />
                          <InputOTPSlot index={5} />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    
                    <p className="text-xs text-muted-foreground">
                      For demo purposes, use OTP: 123456
                    </p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      onClick={verifyOTP}
                      disabled={otpVerification.otp.length !== 6}
                      className="flex-1"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Verify OTP
                    </Button>
                    <Button variant="outline" onClick={cancelOTPVerification}>
                      Cancel
                    </Button>
                  </div>
                </>
              )}
              
              {otpVerification.step === 'verified' && (
                <div className="text-center space-y-4">
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <CheckCircle className="w-8 h-8 mx-auto text-green-600 mb-2" />
                    <p className="text-sm font-medium text-green-800">Verification Successful!</p>
                    <p className="text-xs text-green-700">
                      Aadhar details verified with registered mobile number
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor={`number-${docType.key}`}>Document Number(s)</Label>
                <Input
                  id={`number-${docType.key}`}
                  type="text"
                  placeholder="Enter document number(s) separated by comma"
                  value={documentNumbers}
                  onChange={(e) => setDocumentNumbers(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  You can enter multiple document numbers separated by commas
                </p>
              </div>
              <div>
                <Label htmlFor={`file-${docType.key}`}>Upload Document</Label>
                <Input
                  id={`file-${docType.key}`}
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
                  <p className="text-xs text-muted-foreground mt-1">
                    Accepted formats: JPG, PNG, PDF (Max: 50MB)
                  </p>
                </div>
                
                {docType.key === 'aadhar' && (
                  <div className="flex space-x-2">
                    <Button 
                      type="button"
                      onClick={() => startOTPVerification(docType.key)}
                      variant="outline"
                      className="flex-1"
                    >
                      <Smartphone className="w-4 h-4 mr-2" />
                      Verify with OTP
                    </Button>
                  </div>
                )}
                
                <Button 
                  type="submit" 
                  disabled={!file || !documentNumbers.trim() || isUploading}
                  className="w-full"
                >
                  {isUploading ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload {docType.label}
                    </>
                  )}
                </Button>
            </form>
          )}
        </CardContent>
      </Card>
    );
  };

  const approvedDocs = documents.filter(d => d.status === 'approved').length;
  const totalDocs = documentTypes.length;
  const isKYCComplete = approvedDocs === totalDocs;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">KYC Verification</h1>
          <p className="text-muted-foreground mb-4">
            Complete your KYC verification to earn 1000 bonus points and access all features.
          </p>
          
          <div className="flex items-center space-x-4">
            <div className="flex-1 bg-secondary rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${(approvedDocs / totalDocs) * 100}%` }}
              />
            </div>
            <span className="text-sm font-medium">{approvedDocs}/{totalDocs} Complete</span>
          </div>

          {isKYCComplete && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                <div>
                  <h3 className="font-semibold text-green-800">KYC Verification Complete!</h3>
                  <p className="text-sm text-green-700">
                    Congratulations! You've earned 1000 bonus points.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documentTypes.map((docType) => (
            <DocumentUploadCard key={docType.key} docType={docType} />
          ))}
        </div>

        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Important Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>• All documents will be verified within 24-48 hours.</p>
            <p>• Ensure documents are clear and all details are visible.</p>
            <p>• You'll receive 1000 bonus points once all documents are approved.</p>
            <p>• Document verification is mandatory for offering rides.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { Check, X, Eye, FileText, CreditCard, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface KYCDocument {
  id: string;
  user_id: string;
  document_type: string;
  document_number: string;
  document_url: string;
  status: string;
  uploaded_at: string;
  profiles: {
    full_name: string;
    phone: string;
  } | null;
}

interface KYCVerificationPanelProps {
  onStatsUpdate: () => void;
}

export function KYCVerificationPanel({ onStatsUpdate }: KYCVerificationPanelProps) {
  const [documents, setDocuments] = useState<KYCDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<KYCDocument | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchPendingKYCDocuments();
  }, []);

  const fetchPendingKYCDocuments = async () => {
    try {
      // First get KYC documents with pending status
      const { data: kycData, error: kycError } = await supabase
        .from('kyc_documents')
        .select('*')
        .eq('status', 'pending')
        .order('uploaded_at', { ascending: false });

      if (kycError) throw kycError;

      // Then get profile data for each user
      if (kycData && kycData.length > 0) {
        const userIds = kycData.map(doc => doc.user_id);
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, full_name, phone')
          .in('user_id', userIds);

        if (profilesError) throw profilesError;

        // Combine the data
        const documentsWithProfiles = kycData.map(doc => ({
          ...doc,
          profiles: profilesData?.find(p => p.user_id === doc.user_id) || { full_name: 'Unknown', phone: '' }
        }));

        setDocuments(documentsWithProfiles as KYCDocument[]);
      } else {
        setDocuments([]);
      }
    } catch (error) {
      console.error('Error fetching KYC documents:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch KYC documents',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateDocumentStatus = async (documentId: string, status: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('kyc_documents')
        .update({ 
          status,
          verified_at: new Date().toISOString()
        })
        .eq('id', documentId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Document ${status} successfully`,
      });

      // Refresh the list
      fetchPendingKYCDocuments();
      onStatsUpdate();
    } catch (error) {
      console.error('Error updating document status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update document status',
        variant: 'destructive',
      });
    }
  };

  const getDocumentTypeIcon = (type: string) => {
    switch (type) {
      case 'aadhaar':
        return <CreditCard className="h-4 w-4" />;
      case 'pan':
        return <FileText className="h-4 w-4" />;
      case 'driving_license':
        return <User className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getDocumentTypeName = (type: string) => {
    switch (type) {
      case 'aadhaar':
        return 'Aadhaar Card';
      case 'pan':
        return 'PAN Card';
      case 'driving_license':
        return 'Driving License';
      default:
        return type;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'approved':
        return <Badge variant="default">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>KYC Verification</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading KYC documents...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>KYC Verification</CardTitle>
        <p className="text-sm text-muted-foreground">
          Review and approve customer KYC documents
        </p>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No pending KYC documents
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Document Type</TableHead>
                  <TableHead>Document Number</TableHead>
                  <TableHead>Upload Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{doc.profiles?.full_name || 'N/A'}</div>
                        <div className="text-sm text-muted-foreground">{doc.profiles?.phone || 'N/A'}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getDocumentTypeIcon(doc.document_type)}
                        {getDocumentTypeName(doc.document_type)}
                      </div>
                    </TableCell>
                    <TableCell>{doc.document_number}</TableCell>
                    <TableCell>
                      {new Date(doc.uploaded_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{getStatusBadge(doc.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedDoc(doc)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Document Verification</DialogTitle>
                            </DialogHeader>
                            {selectedDoc && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="text-sm font-medium">Customer Name</label>
                                    <p className="text-sm text-muted-foreground">{selectedDoc.profiles?.full_name || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Phone</label>
                                    <p className="text-sm text-muted-foreground">{selectedDoc.profiles?.phone || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Document Type</label>
                                    <p className="text-sm text-muted-foreground">{getDocumentTypeName(selectedDoc.document_type)}</p>
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Document Number</label>
                                    <p className="text-sm text-muted-foreground">{selectedDoc.document_number}</p>
                                  </div>
                                </div>
                                
                                <div>
                                   <label className="text-sm font-medium">Document Image</label>
                                   <div className="mt-2 border rounded-lg p-4">
                                     <img
                                       src={selectedDoc.document_url}
                                       alt="KYC Document"
                                       className="max-w-full h-auto rounded"
                                       onError={(e) => {
                                         console.error('Failed to load document image:', selectedDoc.document_url);
                                         (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjEwMCIgeT0iNTUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+RG9jdW1lbnQgTm90IEZvdW5kPC90ZXh0Pjwvc3ZnPg==';
                                       }}
                                     />
                                   </div>
                                </div>

                                <div className="flex gap-2 pt-4">
                                  <Button
                                    onClick={() => {
                                      updateDocumentStatus(selectedDoc.id, 'approved');
                                      setSelectedDoc(null);
                                    }}
                                    className="flex items-center gap-2"
                                  >
                                    <Check className="h-4 w-4" />
                                    Approve
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() => {
                                      updateDocumentStatus(selectedDoc.id, 'rejected');
                                      setSelectedDoc(null);
                                    }}
                                    className="flex items-center gap-2"
                                  >
                                    <X className="h-4 w-4" />
                                    Reject
                                  </Button>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                        
                        <Button
                          size="sm"
                          onClick={() => updateDocumentStatus(doc.id, 'approved')}
                          className="flex items-center gap-1"
                        >
                          <Check className="h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => updateDocumentStatus(doc.id, 'rejected')}
                          className="flex items-center gap-1"
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
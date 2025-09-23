-- Update storage policies for SDKR_Bucket to allow proper document uploads and admin access

-- Users can upload their own documents to SDKR_Bucket
CREATE POLICY "Users can upload documents" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'SDKR_Bucket' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can view their own documents
CREATE POLICY "Users can view their own documents" ON storage.objects
FOR SELECT USING (
  bucket_id = 'SDKR_Bucket' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can update their own documents
CREATE POLICY "Users can update their own documents" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'SDKR_Bucket' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Admins can view all documents in SDKR_Bucket
CREATE POLICY "Admins can view all documents" ON storage.objects
FOR SELECT USING (
  bucket_id = 'SDKR_Bucket' AND 
  is_admin(auth.uid())
);

-- Admins can update document status/metadata
CREATE POLICY "Admins can update documents" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'SDKR_Bucket' AND 
  is_admin(auth.uid())
);
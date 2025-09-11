import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { updateProfile } from '../store/slices/userSlice';
import styled from 'styled-components';
import { FaArrowLeft, FaCamera } from 'react-icons/fa';

const ProfileContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f5f7fb;
`;

const Header = styled.header`
  display: flex;
  align-items: center;
  padding: 1rem;
  background-color: #1a73e8;
  color: white;
`;

const BackButton = styled.button`
  background: none;
  border: none;
  color: white;
  font-size: 1.25rem;
  cursor: pointer;
  margin-right: 1rem;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 1.5rem;
`;

const Content = styled.main`
  flex: 1;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const ProfileCard = styled.div`
  width: 100%;
  max-width: 500px;
  background-color: white;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  overflow: hidden;
`;

const AvatarSection = styled.div`
  position: relative;
  background-color: #1a73e8;
  height: 150px;
  display: flex;
  justify-content: center;
`;

const AvatarWrapper = styled.div`
  position: absolute;
  bottom: -50px;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  border: 3px solid white;
  background-color: #e1e1e1;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  color: #1a73e8;
`;

const Avatar = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

const CameraButton = styled.label`
  position: absolute;
  bottom: 0;
  right: 0;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: #1a73e8;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
`;

const FileInput = styled.input`
  display: none;
`;

const ProfileForm = styled.form`
  padding: 4rem 2rem 2rem;
`;

const FormGroup = styled.div`
  margin-bottom: 1.5rem;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #333;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  
  &:focus {
    border-color: #1a73e8;
    outline: none;
  }
`;

const Button = styled.button`
  width: 100%;
  padding: 0.75rem;
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #0d66da;
  }
  
  &:disabled {
    background-color: #a0c3ff;
    cursor: not-allowed;
  }
`;

const ErrorMessage = styled.div`
  color: #d32f2f;
  margin-bottom: 1.5rem;
`;

const SuccessMessage = styled.div`
  color: #388e3c;
  margin-bottom: 1.5rem;
`;

const Profile = () => {
  const [formData, setFormData] = useState({
    username: '',
    profilePicture: null,
  });
  
  const [previewImage, setPreviewImage] = useState(null);
  const [success, setSuccess] = useState(null);
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { user } = useSelector((state) => state.auth);
  const { loading, error } = useSelector((state) => state.user);
  
  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        profilePicture: null,
      });
    }
  }, [user]);
  
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    
    if (file) {
      // For demo purposes, we're just using a local URL
      // In a real app, you'd upload this to a server
      const imageUrl = URL.createObjectURL(file);
      
      setPreviewImage(imageUrl);
      setFormData({
        ...formData,
        profilePicture: file,
      });
    }
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // In a real app, you'd handle file upload here
    const updateData = {
      username: formData.username,
      // For a real app, this would be the URL returned from file upload
      profilePicture: previewImage || user?.profilePicture,
    };
    
    dispatch(updateProfile(updateData))
      .unwrap()
      .then(() => {
        setSuccess('Profile updated successfully');
        setTimeout(() => setSuccess(null), 3000);
      });
  };
  
  const handleBackClick = () => {
    navigate('/');
  };
  
  if (!user) {
    return <div>Loading...</div>;
  }
  
  return (
    <ProfileContainer>
      <Header>
        <BackButton onClick={handleBackClick}>
          <FaArrowLeft />
        </BackButton>
        <Title>Edit Profile</Title>
      </Header>
      
      <Content>
        <ProfileCard>
          <AvatarSection>
            <AvatarWrapper>
              {previewImage || user.profilePicture ? (
                <Avatar 
                  src={previewImage || user.profilePicture} 
                  alt={user.username} 
                />
              ) : (
                user.username.charAt(0).toUpperCase()
              )}
              <CameraButton htmlFor="profile-picture">
                <FaCamera size={14} />
              </CameraButton>
              <FileInput
                id="profile-picture"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
            </AvatarWrapper>
          </AvatarSection>
          
          <ProfileForm onSubmit={handleSubmit}>
            {error && <ErrorMessage>{error}</ErrorMessage>}
            {success && <SuccessMessage>{success}</SuccessMessage>}
            
            <FormGroup>
              <Label htmlFor="username">Username</Label>
              <Input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </FormGroup>
            
            <FormGroup>
              <Label htmlFor="email">Email</Label>
              <Input
                type="email"
                id="email"
                value={user.email || ''}
                disabled
              />
              <div style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.25rem' }}>
                Email cannot be changed
              </div>
            </FormGroup>
            
            <Button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Profile'}
            </Button>
          </ProfileForm>
        </ProfileCard>
      </Content>
    </ProfileContainer>
  );
};

export default Profile;

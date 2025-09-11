import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

const NotFoundContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 2rem;
  text-align: center;
  background-color: #f5f7fb;
`;

const NotFoundCode = styled.h1`
  font-size: 8rem;
  font-weight: 700;
  margin: 0;
  color: #1a73e8;
  line-height: 1;
`;

const NotFoundTitle = styled.h2`
  font-size: 2rem;
  margin: 1rem 0 2rem;
  color: #333;
`;

const NotFoundMessage = styled.p`
  font-size: 1.2rem;
  margin-bottom: 2rem;
  color: #666;
  max-width: 500px;
`;

const HomeLink = styled(Link)`
  display: inline-block;
  padding: 0.75rem 1.5rem;
  background-color: #1a73e8;
  color: white;
  text-decoration: none;
  border-radius: 4px;
  font-weight: 500;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #0d66da;
  }
`;

const NotFound = () => {
  return (
    <NotFoundContainer>
      <NotFoundCode>404</NotFoundCode>
      <NotFoundTitle>Page Not Found</NotFoundTitle>
      <NotFoundMessage>
        The page you are looking for might have been removed, had its name changed,
        or is temporarily unavailable.
      </NotFoundMessage>
      <HomeLink to="/">Back to Home</HomeLink>
    </NotFoundContainer>
  );
};

export default NotFound;

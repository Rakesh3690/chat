import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../../services/apiService';

// Send a message
export const sendMessage = createAsyncThunk(
  'message/sendMessage',
  async (messageData, { rejectWithValue }) => {
    try {
      console.log('Sending message via API:', messageData);
      const response = await apiClient.post('/messages', messageData);
      console.log('API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Message API error:', error);
      return rejectWithValue(
        error.response?.data?.message || 'Failed to send message'
      );
    }
  }
);

// Get messages for a session
export const getMessages = createAsyncThunk(
  'message/getMessages',
  async ({ sessionId, page = 1, limit = 50 }, { rejectWithValue }) => {
    try {
      console.log('Getting messages for sessionId:', sessionId);
      const response = await apiClient.get(
        `/messages/${sessionId}?page=${page}&limit=${limit}`
      );
      console.log('Got messages response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error getting messages:', error.response?.data?.message || error.message);
      return rejectWithValue(
        error.response?.data?.message || 'Failed to get messages'
      );
    }
  }
);

// Delete a message
export const deleteMessage = createAsyncThunk(
  'message/deleteMessage',
  async (messageId, { rejectWithValue }) => {
    try {
      const response = await apiClient.delete(`/messages/${messageId}`);
      return { messageId, ...response.data };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to delete message'
      );
    }
  }
);

// React to a message
export const reactToMessage = createAsyncThunk(
  'message/reactToMessage',
  async ({ messageId, emoji }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/messages/${messageId}/reaction`, {
        emoji,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to react to message'
      );
    }
  }
);

// Remove a reaction from a message
export const removeReaction = createAsyncThunk(
  'message/removeReaction',
  async ({ messageId, emoji }, { rejectWithValue }) => {
    try {
      const response = await apiClient.delete(`/reactions/${messageId}/${emoji}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to remove reaction'
      );
    }
  }
);

const messageSlice = createSlice({
  name: 'message',
  initialState: {
    messages: [],
    totalCount: 0,
    currentPage: 1,
    totalPages: 1,
    loading: false,
    error: null,
    userTyping: null,
  },
  reducers: {
    clearMessageError: (state) => {
      state.error = null;
    },
    addMessage: (state, action) => {
      console.log('Adding message to state:', action.payload);
      
      // Validate message data
      if (!action.payload || !action.payload.content) {
        console.error('Received invalid message data:', action.payload);
        return;
      }
      
      // Generate consistent ID for message comparison
      const messageToAdd = {
        ...action.payload,
        id: action.payload.id || `temp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      };
      
      // Check if message already exists to avoid duplicates - stricter check
      const messageExists = state.messages.some(msg => {
        if (!msg) return false;
        
        // Check by ID first
        if (msg.id === messageToAdd.id) {
          console.log('Duplicate detected by ID match');
          return true;
        }
        
        // Check by database ID if available
        if (msg.id && messageToAdd.id && msg.id.toString() === messageToAdd.id.toString()) {
          console.log('Duplicate detected by string ID match');
          return true;
        }
        
        // Fallback to content + sender + time check
        const contentMatch = msg.content === messageToAdd.content;
        const senderMatch = msg.senderId && messageToAdd.senderId && 
                           msg.senderId.toString() === messageToAdd.senderId.toString();
        
        // Get timestamps
        const msgTime = new Date(msg.createdAt || msg.timestamp || Date.now()).getTime();
        const newMsgTime = new Date(messageToAdd.createdAt || messageToAdd.timestamp || Date.now()).getTime();
        const timeMatch = Math.abs(msgTime - newMsgTime) < 5000; // 5 second window
        
        if (contentMatch && senderMatch && timeMatch) {
          console.log('Duplicate detected by content+sender+time match');
          return true;
        }
        
        return false;
      });
      
      // Only add if not a duplicate
      if (!messageExists) {
        console.log('Message is unique, adding to state');
        state.messages = [messageToAdd, ...state.messages];
        state.totalCount = state.totalCount + 1;
      } else {
        console.log('Message already exists, not adding duplicate');
      }
    },
    updateMessageReaction: (state, action) => {
      const { messageId, reaction, userId, emoji, action: reactionAction } = action.payload;
      
      state.messages = state.messages.map(message => {
        if (message.id === messageId) {
          const updatedMessage = { ...message };
          
          // Initialize messageReactions array if it doesn't exist
          if (!updatedMessage.messageReactions) {
            updatedMessage.messageReactions = [];
          }
          
          if (reactionAction === 'add') {
            // Add reaction
            updatedMessage.messageReactions.push(reaction);
          } else if (reactionAction === 'remove') {
            // Remove reaction
            updatedMessage.messageReactions = updatedMessage.messageReactions.filter(
              r => !(r.userId === userId && r.emoji === emoji)
            );
          }
          
          return updatedMessage;
        }
        return message;
      });
    },
    setUserTyping: (state, action) => {
      state.userTyping = action.payload;
    },
    clearMessages: (state) => {
      state.messages = [];
      state.totalCount = 0;
      state.currentPage = 1;
      state.totalPages = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      // Send Message
      .addCase(sendMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.loading = false;
        console.log('Send message fulfilled:', action.payload);
        state.messages = [action.payload.data, ...state.messages];
        state.totalCount = state.totalCount + 1;
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Send message rejected:', action.payload);
      })
      
      // Get Messages
      .addCase(getMessages.pending, (state) => {
        state.loading = true;
        state.error = null;
        console.log('Getting messages (pending)');
      })
      .addCase(getMessages.fulfilled, (state, action) => {
        state.loading = false;
        console.log('Get messages fulfilled with data:', action.payload);
        state.messages = action.payload.messages;
        state.totalCount = action.payload.totalCount;
        state.currentPage = action.payload.currentPage;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(getMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Get messages rejected:', action.payload);
      })
      
      // Delete Message
      .addCase(deleteMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages = state.messages.filter(
          message => message.id !== action.payload.messageId
        );
        state.totalCount = state.totalCount - 1;
      })
      .addCase(deleteMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // React to Message
      .addCase(reactToMessage.fulfilled, (state, action) => {
        const { messageId, messageReactions } = action.payload;
        
        state.messages = state.messages.map(message => 
          message.id === messageId
            ? { ...message, messageReactions }
            : message
        );
      });
  },
});

export const {
  clearMessageError,
  addMessage,
  updateMessageReaction,
  setUserTyping,
  clearMessages,
} = messageSlice.actions;

export default messageSlice.reducer;

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  doc, 
  setDoc,
  QueryDocumentSnapshot 
} from 'firebase/firestore';
import { 
  onAuthStateChanged, 
  signOut,
  User as AuthUser 
} from 'firebase/auth';
import { db, auth, signInWithEmailAndPassword, sendPasswordResetEmail } from '../lib/firebase';

export type Member = {
  id: string;
  name: string;
  email: string;
  created_at: string;
  disabled?: boolean;
};

type AuthContextType = {
  currentMember: Member | null;
  members: Member[]; // Kept for potential display; remove if unused
  login: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMembers: () => Promise<void>;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshMembers = useCallback(async () => {
    try {
      const q = query(collection(db, 'members'), orderBy('name'));
      const snapshot = await getDocs(q);
      const memberData = snapshot.docs.map((d: QueryDocumentSnapshot) => ({
        id: d.id,
        ...d.data()
      })) as Member[];
      setMembers(memberData);
    } catch (error) {
      console.error('Error refreshing members:', error);
    }
  }, []);

  // Sync auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user: AuthUser | null) => {
      if (user) {
        // Fetch profile from Firestore by email
        try {
          const q = query(collection(db, 'members'), where('email', '==', user.email));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            const memberDoc = snapshot.docs[0];
            const data = memberDoc.data();
            setCurrentMember({ 
              id: memberDoc.id, 
              name: data.name || user.email, // Fallback to email if no name
              email: user.email!,
              created_at: data.created_at || new Date().toISOString() 
            });
          } else {
            // No profile? Create one first, then set currentMember
            const now = new Date().toISOString();
            const memberRef = doc(db, 'members', user.uid); // Use uid as doc ID for uniqueness
            await setDoc(memberRef, {
              name: user.displayName || user.email, // Use displayName if available, else email
              email: user.email!,
              created_at: now
            });
            // No profile? Create minimal or error (assuming pre-created)
            setCurrentMember({ 
              id: user.uid, 
              name: user.email!, 
              email: user.email!, 
              created_at: new Date().toISOString() 
            });
          }
        } catch (error) {
          console.error('Error fetching member profile:', error);
          setCurrentMember(null);
        }
      } else {
        setCurrentMember(null);
      }
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);


  const login = async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      // onAuthStateChanged will handle setting currentMember
      if (!userCredential.user.email) {
        throw new Error('Invalid credentials');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      // Map common Firebase errors
      if (error.code === 'auth/user-not-found') {
        throw new Error('No account found with this email');
      } else if (error.code === 'auth/wrong-password') {
        throw new Error('Incorrect password');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Invalid email address');
      } else {
        throw new Error('Login failed. Please try again.');
      }
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      console.error('Reset password error:', error);
      if (error.code === 'auth/user-not-found') {
        throw new Error('No account found with this email');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Invalid email address');
      } else {
        throw new Error('Failed to send reset email. Please try again.');
      }
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      // onAuthStateChanged will handle nulling currentMember
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentMember,
        members,
        login,
        resetPassword,
        logout,
        refreshMembers,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { 
  ChatMessage, 
  ChatRequest, 
  ChatResponse, 
  ConversationHistory 
} from '../models';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = '/api/v1/chat';
  private sessionId: string;
  
  private messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
  public messages$ = this.messagesSubject.asObservable();
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient) {
    this.sessionId = this.generateSessionId();
    console.log('🔧 ChatService inicializado');
    console.log('📍 Session ID:', this.sessionId);
    this.loadHistory();
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  sendMessage(message: string): Observable<ChatResponse> {
    console.log('📤 Enviando mensagem:', message);
    this.loadingSubject.next(true);
    
    const userMessage: ChatMessage = {
      role: 'user',
      content: message,
      timestamp: new Date()
    };
    
    // Adicionar mensagem do usuário imediatamente
    const currentMessages = this.messagesSubject.value;
    const updatedMessages = [...currentMessages, userMessage];
    this.messagesSubject.next(updatedMessages);
    console.log('📨 Mensagens após adicionar usuário:', updatedMessages.length);

    const request: ChatRequest = {
      message,
      sessionId: this.sessionId
    };

    console.log('📡 Request:', request);

    return this.http.post<ChatResponse>(this.apiUrl, request).pipe(
      tap(response => {
        console.log('✅ Resposta recebida:', response);
        
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: response.response,
          timestamp: new Date(response.timestamp),
          tokensUsed: response.tokensUsed
        };
        
        // Adicionar resposta do assistente
        const messages = this.messagesSubject.value;
        const newMessages = [...messages, assistantMessage];
        console.log('📨 Mensagens após adicionar assistente:', newMessages.length);
        console.log('📨 Última mensagem:', newMessages[newMessages.length - 1]);
        
        this.messagesSubject.next(newMessages);
        this.loadingSubject.next(false);
        
        console.log('✅ Estado atualizado. Loading:', false);
      }),
      catchError(error => {
        console.error('❌ Erro na requisição:', error);
        this.loadingSubject.next(false);
        throw error;
      })
    );
  }

  getHistory(): Observable<ConversationHistory> {
    console.log('📜 Buscando histórico...');
    return this.http.get<ConversationHistory>(`${this.apiUrl}/sessions/${this.sessionId}/history`);
  }

  clearHistory(): Observable<any> {
    console.log('🗑️ Limpando histórico...');
    return this.http.delete(`${this.apiUrl}/sessions/${this.sessionId}/history`).pipe(
      tap(() => {
        this.messagesSubject.next([]);
        this.sessionId = this.generateSessionId();
        console.log('✅ Histórico limpo. Nova sessão:', this.sessionId);
      })
    );
  }

  private loadHistory(): void {
    console.log('📂 Carregando histórico...');
    this.getHistory().subscribe({
      next: (history) => {
        console.log('✅ Histórico carregado:', history);
        const messages: ChatMessage[] = history.messages.map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: new Date(msg.timestamp),
          tokensUsed: msg.tokensUsed
        }));
        this.messagesSubject.next(messages);
      },
      error: (error) => {
        console.log('⚠️ Erro ao carregar histórico (normal para nova sessão):', error.status);
        this.messagesSubject.next([]);
      }
    });
  }

  getSessionId(): string {
    return this.sessionId;
  }

  // Método para debug
  getCurrentMessages(): ChatMessage[] {
    return this.messagesSubject.value;
  }
}

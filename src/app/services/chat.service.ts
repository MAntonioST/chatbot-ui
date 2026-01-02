import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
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
    this.loadHistory();
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  sendMessage(message: string): Observable<ChatResponse> {
    this.loadingSubject.next(true);
    
    const userMessage: ChatMessage = {
      role: 'user',
      content: message,
      timestamp: new Date()
    };
    
    const currentMessages = this.messagesSubject.value;
    this.messagesSubject.next([...currentMessages, userMessage]);

    const request: ChatRequest = {
      message,
      sessionId: this.sessionId
    };

    return this.http.post<ChatResponse>(this.apiUrl, request).pipe(
      tap(response => {
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: response.response,
          timestamp: new Date(response.timestamp),
          tokensUsed: response.tokensUsed
        };
        
        const messages = this.messagesSubject.value;
        this.messagesSubject.next([...messages, assistantMessage]);
        this.loadingSubject.next(false);
      }),
      tap({
        error: () => this.loadingSubject.next(false)
      })
    );
  }

  getHistory(): Observable<ConversationHistory> {
    return this.http.get<ConversationHistory>(`${this.apiUrl}/sessions/${this.sessionId}/history`);
  }

  clearHistory(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/sessions/${this.sessionId}/history`).pipe(
      tap(() => {
        this.messagesSubject.next([]);
        this.sessionId = this.generateSessionId();
      })
    );
  }

  private loadHistory(): void {
    this.getHistory().subscribe({
      next: (history) => {
        const messages: ChatMessage[] = history.messages.map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: new Date(msg.timestamp),
          tokensUsed: msg.tokensUsed
        }));
        this.messagesSubject.next(messages);
      },
      error: () => {
        this.messagesSubject.next([]);
      }
    });
  }

  getSessionId(): string {
    return this.sessionId;
  }
}

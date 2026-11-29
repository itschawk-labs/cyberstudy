import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Entry, Kind, RecordsService, YouTubeVideo } from './records.service';
type Field={key:string; label:string; required?:boolean; options?:string[]; multiline?:boolean; type?:string};
const configurations:Record<Kind,{title:string; intro:string; fields:Field[]}>= {
 topics:{title:'Study Topics',intro:'Organize the cybersecurity concepts you are learning.',fields:[
 {key:'topicName',label:'Topic name',required:true},{key:'category',label:'Category',required:true},
 {key:'description',label:'Description',multiline:true},{key:'difficulty',label:'Difficulty',required:true,options:['Beginner','Intermediate','Advanced']},
 {key:'status',label:'Status',required:true,options:['Not Started','In Progress','Completed']},{key:'notes',label:'Notes',multiline:true}]},
 labs:{title:'Lab Tracker',intro:'Record your hands-on labs and technical progress.',fields:[
 {key:'title',label:'Lab name',required:true},{key:'relatedTopic',label:'Related topic'},{key:'description',label:'Description',multiline:true},
 {key:'tools',label:'Tools used'},{key:'labDate',label:'Lab date',type:'date'},
 {key:'status',label:'Completion status',required:true,options:['Not Started','In Progress','Completed']},{key:'notes',label:'Notes',multiline:true}]},
 resources:{title:'Learning Resources',intro:'Save useful documentation, courses, tutorials, and videos.',fields:[
 {key:'title',label:'Resource title',required:true},{key:'type',label:'Resource type',required:true,options:['Article','Video','Documentation','Tutorial','Course','Website']},
 {key:'relatedTopic',label:'Related topic'},{key:'description',label:'Description',multiline:true},{key:'link',label:'URL',type:'url'},{key:'notes',label:'Notes',multiline:true}]}
};
@Component({selector:'app-records-page',standalone:true,imports:[CommonModule,FormsModule,ReactiveFormsModule],templateUrl:'./records-page.html'})
export class RecordsPage implements OnInit {
 kind:Kind='topics'; config=configurations.topics; entries:Entry[]=[];
 form=new FormGroup<Record<string,FormControl<string>>>({});
 editingId:string|null=null; pendingDeleteId:string|null=null; busy=false; notice=''; error='';
 youtubeQuery='';
youtubeVideos:YouTubeVideo[]=[];
youtubeSearching=false;
youtubeError='';
youtubeNotice='';
savingVideoId:string|null=null;
 constructor(
  private route: ActivatedRoute,
  private api: RecordsService,
  private cdr: ChangeDetectorRef
){}
 ngOnInit():void {this.route.data.subscribe(data=>{
  this.kind=(data['kind'] as Kind)||'topics';this.config=configurations[this.kind];
  const controls:Record<string,FormControl<string>>={};
  for(const field of this.config.fields) controls[field.key]=new FormControl('',{nonNullable:true,validators:field.required?[Validators.required]:[]});
  this.form=new FormGroup(controls);this.cancel();this.load();
 });}
 load(): void {
  this.error = '';
  this.api.all(this.kind).subscribe({
    next: entries => {
      this.entries = entries;
      this.cdr.detectChanges();
    },
    error:(err)=>{
  console.log('YouTube search error:', err);

  if(err.status===503){
    this.youtubeError='YouTube search is currently unavailable because the API is not configured.';
  } else if(err.status===400){
    this.youtubeError='Enter a valid search term between 1 and 120 characters.';
  } else {
    this.youtubeError='YouTube search failed. Please try again.';
  }

  this.youtubeSearching=false;
  this.cdr.detectChanges();
}
  });
}
 save():void {if(this.form.invalid){this.form.markAllAsTouched();this.notice='Complete all required fields.';return;}
 if(this.busy)return;const data=this.form.getRawValue();this.busy=true;this.error='';
 const request=this.editingId?this.api.update(this.kind,this.editingId,data):this.api.create(this.kind,data);
 request.subscribe({next:()=>{this.notice=this.editingId?'Updated in MongoDB.':'Saved in MongoDB.';this.cancel();this.load();this.busy=false;},error:()=>{this.error='Save failed; verify your inputs and connection.';this.busy=false;}});
 }
 edit(entry:Entry):void {this.editingId=entry._id;this.pendingDeleteId=null;const values:Record<string,string>={};
 for(const f of this.config.fields)values[f.key]=entry[f.key]||'';this.form.patchValue(values);window.scrollTo({top:0,behavior:'smooth'});}
 askDelete(id:string):void{this.pendingDeleteId=id;}
 confirmDelete():void {if(!this.pendingDeleteId||this.busy)return;const id=this.pendingDeleteId;this.busy=true;
 this.api.delete(this.kind,id).subscribe({next:()=>{if(this.editingId===id)this.cancel();this.pendingDeleteId=null;this.notice='Deleted from MongoDB.';this.load();this.busy=false;},error:()=>{this.error='Delete failed.';this.busy=false;}});}
 cancel():void{this.editingId=null;this.pendingDeleteId=null;this.form.reset();}
searchYouTube():void {
  const query=this.youtubeQuery.trim();

  this.youtubeError='';
  this.youtubeNotice='';

  if(query.length<1 || query.length>120){
    this.youtubeError='Enter a search term between 1 and 120 characters.';
    return;
  }

  this.youtubeSearching=true;
  this.youtubeVideos=[];

  this.api.searchYouTube(query).subscribe({
    next:response=>{
      this.youtubeVideos=response.videos;
      this.youtubeSearching=false;

      if(response.videos.length===0){
        this.youtubeNotice='No videos found. Try another search term.';
      }

      this.cdr.detectChanges();
    },
    error:(err)=>{
      if(err.status===503){
        this.youtubeError='YouTube search is currently unavailable because the API is not configured.';
      } else if(err.status===400){
        this.youtubeError='Enter a valid search term between 1 and 120 characters.';
      } else {
        this.youtubeError='YouTube search failed. Please try again.';
      }

      this.youtubeSearching=false;
      this.cdr.detectChanges();
    }
  });
}

saveYouTubeVideo(video:YouTubeVideo):void {
  if(this.savingVideoId)return;

  this.savingVideoId=video.videoId;
  this.youtubeError='';
  this.youtubeNotice='';

  const resource:Record<string,string>={
    title:video.title,
    type:'Video',
    relatedTopic:'',
    description:video.description,
    link:video.url,
    notes:'Channel: '+video.channel
  };

  this.api.create('resources',resource).subscribe({
    next:()=>{
      this.youtubeNotice='"'+video.title+'" saved to Learning Resources.';
      this.savingVideoId=null;
      this.load();
      this.cdr.detectChanges();
    },
    error:()=>{
      this.youtubeError='Unable to save this video to Learning Resources.';
      this.savingVideoId=null;
      this.cdr.detectChanges();
    }
  });
}

title(entry:Entry):string{
  return entry['topicName']||entry['title']||'Untitled';
}
}
